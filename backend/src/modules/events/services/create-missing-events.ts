import { and, eq, gte, isNull, lt, or, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { eventTags, eventTemplateTags, eventTemplates, events } from '../../../database/schema';
import type { Database } from '../../Database';
import type { StoredEventTemplate } from '../types';
import { listTemplateSlots } from '../utils/list-template-slots';
import { resolveCreationHorizon } from '../utils/resolve-creation-horizon';
import { createCurrentTemplateCondition, createCurrentTemplateGuard } from './event-statements';

/** Keeps each JSON parameter far below D1's size limit for one bound value. */
const SLOTS_PER_INSERT = 500;
/** Gives up only when other writes keep winning, which normal use cannot cause. */
const MAX_CREATION_ATTEMPTS = 3;
const CONTENTION_ERROR = 'Events kept changing while missing days were created';

/** Describes the days one series still misses up to the horizon. */
interface TemplateCreationParams {
  readonly database: Database;
  readonly template: StoredEventTemplate;
  readonly horizon: Date;
  readonly now: Date;
}

/**
 * Builds the writes that create one series' missing days. Only those days start at or after the old
 * `generatedUntil`, which is how the tags reach them and no others. Moving that marker runs last
 * and raises the revision, so the guards of the inserts still see the version that was read.
 */
const createTemplateStatements = ({
  database,
  template,
  horizon,
  now,
}: TemplateCreationParams): readonly BatchItem<'sqlite'>[] => {
  const duration = template.endsAt.getTime() - template.startsAt.getTime();
  const slots = listTemplateSlots({ template, from: template.generatedUntil, to: horizon }).map(
    (slot) => ({
      id: crypto.randomUUID(),
      startsAt: slot.getTime(),
      endsAt: slot.getTime() + duration,
    }),
  );
  const slotChunks = Array.from(
    { length: Math.ceil(slots.length / SLOTS_PER_INSERT) },
    (_, chunkIndex) =>
      slots.slice(chunkIndex * SLOTS_PER_INSERT, (chunkIndex + 1) * SLOTS_PER_INSERT),
  );

  return [
    ...slotChunks.map((chunk) =>
      database.insert(events).select(
        sql`select json_extract(slot.value, '$.id'), ${eventTemplates.userId},
            ${eventTemplates.title}, ${eventTemplates.description},
            json_extract(slot.value, '$.startsAt'), json_extract(slot.value, '$.endsAt'),
            ${eventTemplates.id}, json_extract(slot.value, '$.startsAt'),
            ${now.getTime()}, ${now.getTime()}
          from ${eventTemplates}, json_each(${JSON.stringify(chunk)}) as slot
          where ${createCurrentTemplateCondition(template)}`,
      ),
    ),
    database.insert(eventTags).select(
      sql`select ${events.id}, ${eventTemplateTags.tagId}
        from ${events} inner join ${eventTemplateTags}
          on ${eventTemplateTags.templateId} = ${events.templateId}
        where ${and(
          eq(events.templateId, template.id),
          gte(events.templateSlotAt, template.generatedUntil),
          createCurrentTemplateGuard({ database, template }),
        )}`,
    ),
    database
      .update(eventTemplates)
      .set({ generatedUntil: horizon, revision: template.revision + 1 })
      .where(createCurrentTemplateCondition(template))
      .returning({ id: eventTemplates.id }),
  ];
};

/** Describes series read earlier that miss days before the horizon. */
export interface WriteMissingEventsParams {
  readonly database: Database;
  readonly templates: readonly StoredEventTemplate[];
  readonly horizon: Date;
  readonly now: Date;
}

/**
 * Creates missing days in one transaction; `false` when any series was stale and got nothing. Only
 * the marker updates return rows, so an empty row list is a series that changed meanwhile.
 */
export const writeMissingEvents = async ({
  database,
  templates,
  horizon,
  now,
}: WriteMissingEventsParams): Promise<boolean> => {
  const [firstStatement, ...otherStatements] = templates.flatMap((template) =>
    createTemplateStatements({ database, template, horizon, now }),
  );
  if (firstStatement === undefined) {
    return true;
  }
  const results: readonly unknown[] = await database.batch([firstStatement, ...otherStatements]);
  return results.every((rows) => !Array.isArray(rows) || rows.length > 0);
};

/** Describes the range a user opened. */
export interface CreateMissingEventsParams {
  readonly database: Database;
  readonly userId: string;
  readonly rangeEnd: Date;
  readonly now: Date;
  readonly attemptNumber?: number;
}

/** Creates the series days a range needs, reading again when another write got there first. */
export const createMissingEvents = async ({
  database,
  userId,
  rangeEnd,
  now,
  attemptNumber = 1,
}: CreateMissingEventsParams): Promise<void> => {
  const horizon = resolveCreationHorizon({ rangeEnd, now });
  const templates = await database
    .select()
    .from(eventTemplates)
    .where(
      and(
        eq(eventTemplates.userId, userId),
        lt(eventTemplates.generatedUntil, horizon),
        or(
          isNull(eventTemplates.repeatUntil),
          lt(eventTemplates.generatedUntil, eventTemplates.repeatUntil),
        ),
      ),
    );
  const wereAllCurrent = await writeMissingEvents({ database, templates, horizon, now });
  if (wereAllCurrent) {
    return;
  }
  if (attemptNumber === MAX_CREATION_ATTEMPTS) {
    throw new Error(CONTENTION_ERROR);
  }
  await createMissingEvents({
    database,
    userId,
    rangeEnd,
    now,
    attemptNumber: attemptNumber + 1,
  });
};
