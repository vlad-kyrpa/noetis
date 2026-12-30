import { and, eq, inArray } from 'drizzle-orm';
import { eventTags, events } from '../../../database/schema';
import type { Database } from '../../Database';
import type { EventDetails, StoredEvent } from '../types';
import {
  createDayColumns,
  createLinkEventTagsStatement,
  createOneTimeEventCondition,
} from './event-statements';

/** Describes a one-time event to store. */
export interface InsertSingleEventParams {
  readonly database: Database;
  readonly userId: string;
  readonly details: EventDetails;
  readonly tagIds: readonly string[];
  readonly now: Date;
}

/** Stores a one-time event together with its tags. */
export const insertSingleEvent = async ({
  database,
  userId,
  details,
  tagIds,
  now,
}: InsertSingleEventParams): Promise<void> => {
  const id = crypto.randomUUID();
  await database.batch([
    database
      .insert(events)
      .values({ id, userId, ...createDayColumns(details), createdAt: now, updatedAt: now }),
    createLinkEventTagsStatement({ database, recordId: id, tagIds }),
  ]);
};

/** Describes the new content of one stored event. */
export interface SaveSingleEventParams {
  readonly database: Database;
  readonly event: StoredEvent;
  readonly details: EventDetails;
  readonly tagIds: readonly string[];
  readonly now: Date;
}

/** Replaces one stored event and its tags; `false` when the event is gone. */
export const saveSingleEvent = async ({
  database,
  event,
  details,
  tagIds,
  now,
}: SaveSingleEventParams): Promise<boolean> => {
  const ownedEventCondition = and(eq(events.id, event.id), eq(events.userId, event.userId));
  const [updatedRows] = await database.batch([
    database
      .update(events)
      .set({ ...createDayColumns(details), updatedAt: now })
      .where(ownedEventCondition)
      .returning({ id: events.id }),
    database
      .delete(eventTags)
      .where(
        inArray(
          eventTags.eventId,
          database.select({ id: events.id }).from(events).where(ownedEventCondition),
        ),
      ),
    createLinkEventTagsStatement({ database, recordId: event.id, tagIds }),
  ]);
  return updatedRows.length > 0;
};

/** Identifies the one-time event to remove. */
export interface RemoveSingleEventParams {
  readonly database: Database;
  readonly event: StoredEvent;
}

/** Removes a one-time event; `false` when it is gone or became a series meanwhile. */
export const removeSingleEvent = async ({
  database,
  event,
}: RemoveSingleEventParams): Promise<boolean> => {
  const removedRows = await database
    .delete(events)
    .where(createOneTimeEventCondition(event))
    .returning({ id: events.id });
  return removedRows.length > 0;
};
