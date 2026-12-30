import { and, eq, exists, gte, inArray, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { eventTags, eventTemplates, events } from '../../../database/schema';
import type { Database } from '../../Database';
import type { EventDetails, EventSeries, SeriesInput, StoredEvent } from '../types';
import {
  createCurrentTemplateCondition,
  createCurrentTemplateGuard,
  createDayColumns,
  createInsertTemplateStatement,
  createLinkEventTagsStatement,
  createLinkTemplateTagsStatement,
  createOneTimeEventCondition,
} from './event-statements';
import { listTemplateSlots } from '../utils/list-template-slots';

const SMALLEST_TIME_STEP_MS = 1;

/** Describes a new series and, when it replaces something, the guard of its insert. */
interface NewSeriesParams {
  readonly database: Database;
  readonly userId: string;
  readonly input: SeriesInput;
  readonly tagIds: readonly string[];
  readonly now: Date;
  readonly guard?: SQL;
}

/** Builds the statements that store a series and its tags. */
const createSeriesStatements = ({
  database,
  userId,
  input,
  tagIds,
  now,
  guard,
}: NewSeriesParams): readonly [BatchItem<'sqlite'>, BatchItem<'sqlite'>] => {
  const id = crypto.randomUUID();
  const { title, description, startsAt, endsAt, repeat } = input;
  return [
    createInsertTemplateStatement({
      database,
      template: {
        id,
        userId,
        title,
        description,
        startsAt,
        endsAt,
        frequency: repeat.frequency,
        repeatUntil: repeat.until,
        createdAt: now,
        updatedAt: now,
      },
      guard,
    }),
    createLinkTemplateTagsStatement({ database, recordId: id, tagIds }),
  ];
};

/** Stores a new series; its days are created when a range showing them is opened. */
export const insertSeries = async (newSeries: Omit<NewSeriesParams, 'guard'>): Promise<void> => {
  await newSeries.database.batch(createSeriesStatements(newSeries));
};

/** Describes a one-time event that starts repeating. */
export interface ConvertToSeriesParams {
  readonly database: Database;
  readonly event: StoredEvent;
  readonly input: SeriesInput;
  readonly tagIds: readonly string[];
  readonly now: Date;
}

/** Swaps a one-time event for a series; `false` when another request changed it first. */
export const convertToSeries = async ({
  database,
  event,
  input,
  tagIds,
  now,
}: ConvertToSeriesParams): Promise<boolean> => {
  const oneTimeEventCondition = createOneTimeEventCondition(event);
  const guard = exists(
    database.select({ id: events.id }).from(events).where(oneTimeEventCondition),
  );
  const [insertTemplate, linkTags] = createSeriesStatements({
    database,
    userId: event.userId,
    input,
    tagIds,
    now,
    guard,
  });
  const [, , removedRows] = await database.batch([
    insertTemplate,
    linkTags,
    database.delete(events).where(oneTimeEventCondition).returning({ id: events.id }),
  ]);
  return removedRows.length > 0;
};

/**
 * Finds the exclusive end that keeps the days before the selected one, or `null` when none remain.
 * It follows the last kept day directly, so clients showing the end name a day the series has.
 */
const resolveEarlierDaysEnd = ({ template, slotAt }: EventSeries): Date | null => {
  const lastKeptSlot = listTemplateSlots({ template, from: template.startsAt, to: slotAt }).at(-1);
  return lastKeptSlot === undefined
    ? null
    : new Date(lastKeptSlot.getTime() + SMALLEST_TIME_STEP_MS);
};

/** Describes where a series ends and what else must happen in the same transaction. */
interface EndSeriesParams {
  readonly database: Database;
  readonly series: EventSeries;
  readonly precedingStatements: readonly BatchItem<'sqlite'>[];
  readonly now: Date;
}

/**
 * Removes the days from the selected one on and ends the series before it. The statement changing
 * the revision runs last, so the guards of all earlier ones still see the version that was read.
 */
const endSeries = async ({
  database,
  series: { template, slotAt },
  precedingStatements,
  now,
}: EndSeriesParams): Promise<boolean> => {
  const currentTemplateCondition = createCurrentTemplateCondition(template);
  const removeLaterStatement = database
    .delete(events)
    .where(
      and(
        eq(events.templateId, template.id),
        gte(events.templateSlotAt, slotAt),
        createCurrentTemplateGuard({ database, template }),
      ),
    );
  const earlierDaysEnd = resolveEarlierDaysEnd({ template, slotAt });
  const endStatement =
    earlierDaysEnd === null
      ? database
          .delete(eventTemplates)
          .where(currentTemplateCondition)
          .returning({ id: eventTemplates.id })
      : database
          .update(eventTemplates)
          .set({ repeatUntil: earlierDaysEnd, revision: template.revision + 1, updatedAt: now })
          .where(currentTemplateCondition)
          .returning({ id: eventTemplates.id });
  const [firstStatement, ...otherStatements] = [
    ...precedingStatements,
    removeLaterStatement,
    endStatement,
  ];
  const results: readonly unknown[] = await database.batch([firstStatement, ...otherStatements]);
  const endedRows = results.at(-1);
  return Array.isArray(endedRows) && endedRows.length > 0;
};

/** Identifies the series days to remove. */
export interface RemoveLaterDaysParams {
  readonly database: Database;
  readonly series: EventSeries;
  readonly now: Date;
}

/** Removes a day and all later ones; `false` when the series is stale. */
export const removeLaterDays = async (removal: RemoveLaterDaysParams): Promise<boolean> =>
  endSeries({ ...removal, precedingStatements: [] });

/** Describes the series that takes over from the selected day. */
export interface ReplaceLaterDaysParams {
  readonly database: Database;
  readonly event: StoredEvent;
  readonly series: EventSeries;
  readonly input: SeriesInput;
  readonly tagIds: readonly string[];
  readonly now: Date;
}

/** Replaces a day and all later ones with a new series; `false` when the old one is stale. */
export const replaceLaterDays = async ({
  database,
  event,
  series,
  input,
  tagIds,
  now,
}: ReplaceLaterDaysParams): Promise<boolean> =>
  endSeries({
    database,
    series,
    now,
    precedingStatements: createSeriesStatements({
      database,
      userId: event.userId,
      input,
      tagIds,
      now,
      guard: createCurrentTemplateGuard({ database, template: series.template }),
    }),
  });

/** Describes the selected day that stays as a one-time event. */
export interface DetachSeriesDayParams {
  readonly database: Database;
  readonly event: StoredEvent;
  readonly series: EventSeries;
  readonly details: EventDetails;
  readonly tagIds: readonly string[];
  readonly now: Date;
}

/**
 * Ends a series before the selected day and keeps that day alone; `false` when stale. The day
 * leaves the series before the later days are removed, so their removal cannot take it along.
 */
export const detachSeriesDay = async ({
  database,
  event,
  series,
  details,
  tagIds,
  now,
}: DetachSeriesDayParams): Promise<boolean> => {
  const guard = createCurrentTemplateGuard({ database, template: series.template });
  const selectedDayCondition = and(eq(events.id, event.id), eq(events.userId, event.userId), guard);
  const detachStatement = database
    .update(events)
    .set({ ...createDayColumns(details), templateId: null, templateSlotAt: null, updatedAt: now })
    .where(selectedDayCondition);
  const unlinkStatement = database
    .delete(eventTags)
    .where(
      inArray(
        eventTags.eventId,
        database.select({ id: events.id }).from(events).where(selectedDayCondition),
      ),
    );
  return endSeries({
    database,
    series,
    now,
    precedingStatements: [
      detachStatement,
      unlinkStatement,
      createLinkEventTagsStatement({ database, recordId: event.id, tagIds, guard }),
    ],
  });
};

/** Identifies the single series day to remove. */
export interface RemoveSeriesDayParams {
  readonly database: Database;
  readonly event: StoredEvent;
  readonly series: EventSeries;
}

/**
 * Removes one day of a series; `false` when it is already gone. Raising the revision makes a
 * concurrent change of this and later days fail instead of losing the day it was editing.
 */
export const removeSeriesDay = async ({
  database,
  event,
  series,
}: RemoveSeriesDayParams): Promise<boolean> => {
  const selectedDayCondition = and(eq(events.id, event.id), eq(events.userId, event.userId));
  const [, removedRows] = await database.batch([
    database
      .update(eventTemplates)
      .set({ revision: sql`${eventTemplates.revision} + 1` })
      .where(
        and(
          eq(eventTemplates.id, series.template.id),
          eq(eventTemplates.userId, event.userId),
          exists(database.select({ id: events.id }).from(events).where(selectedDayCondition)),
        ),
      ),
    database.delete(events).where(selectedDayCondition).returning({ id: events.id }),
  ]);
  return removedRows.length > 0;
};
