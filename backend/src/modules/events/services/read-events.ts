import { and, asc, eq } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { eventTags, eventTemplates, events, tags } from '../../../database/schema';
import type { Database } from '../../Database';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import type { CalendarEvent, EventTarget } from '../types';

/** Selects the events to return; the condition may only refer to the events table. */
export interface ReadCalendarEventsParams {
  readonly database: Database;
  readonly condition: SQL | undefined;
}

/**
 * Reads events oldest first with their tags and repeat rules. Tags are joined on the same
 * condition instead of an id list, which would exceed D1's parameter limit.
 */
export const readCalendarEvents = async ({
  database,
  condition,
}: ReadCalendarEventsParams): Promise<readonly CalendarEvent[]> => {
  const [rows, tagLabels] = await Promise.all([
    database
      .select({
        event: events,
        frequency: eventTemplates.frequency,
        repeatUntil: eventTemplates.repeatUntil,
      })
      .from(events)
      .leftJoin(eventTemplates, eq(events.templateId, eventTemplates.id))
      .where(condition)
      .orderBy(asc(events.startsAt), asc(events.id)),
    database
      .select({ ownerId: eventTags.eventId, value: tags.label })
      .from(eventTags)
      .innerJoin(events, eq(eventTags.eventId, events.id))
      .innerJoin(tags, eq(eventTags.tagId, tags.id))
      .where(condition)
      .orderBy(asc(tags.label)),
  ]);
  const tagsByEvent = groupValuesByOwner(tagLabels);

  return rows.map(({ event, frequency, repeatUntil }) => {
    const { id, userId, title, description, startsAt, endsAt, createdAt, updatedAt } = event;
    return {
      id,
      userId,
      title,
      description,
      tags: readOwnedValues({ valuesByOwner: tagsByEvent, ownerId: id }),
      startsAt,
      endsAt,
      repeat: frequency === null ? null : { frequency, until: repeatUntil },
      createdAt,
      updatedAt,
    };
  });
};

/** Identifies one user's event. */
export interface ReadEventTargetParams {
  readonly database: Database;
  readonly userId: string;
  readonly id: string;
}

/** Reads an event and its series in one query, so both come from the same moment. */
export const readEventTarget = async ({
  database,
  userId,
  id,
}: ReadEventTargetParams): Promise<EventTarget | null> => {
  const row = await database
    .select({ event: events, template: eventTemplates })
    .from(events)
    .leftJoin(eventTemplates, eq(events.templateId, eventTemplates.id))
    .where(and(eq(events.id, id), eq(events.userId, userId)))
    .get();
  if (row === undefined) {
    return null;
  }
  const { event, template } = row;
  const slotAt = event.templateSlotAt;
  return {
    event,
    series: template === null || slotAt === null ? null : { template, slotAt },
  };
};
