import { and, eq, gt, lt } from 'drizzle-orm';
import { eventTags, events } from '../../../database/schema';
import { success } from '../../common/utils/result';
import { hasAllTagsCondition } from '../../tags/services/has-all-tags-condition';
import { findLabelTagIds } from '../../tags/services/required-tag-ids';
import { resolveTags } from '../../tags/services/resolve-tags';
import {
  EventError,
  EventScope,
  type EventChange,
  type EventFailure,
  type EventInput,
  type EventServiceParams,
  type EventTarget,
  type EventsService,
  type SeriesInput,
} from '../types';
import { createMissingEvents } from './create-missing-events';
import { readCalendarEvents, readEventTarget } from './read-events';
import {
  convertToSeries,
  detachSeriesDay,
  insertSeries,
  removeLaterDays,
  removeSeriesDay,
  replaceLaterDays,
} from './series-writes';
import { insertSingleEvent, removeSingleEvent, saveSingleEvent } from './single-event-writes';

/** Creates the failure the HTTP layer maps to its status. */
const failEvent = (error: EventError): EventFailure => ({ ok: false, error });

/** Narrows an input to one that starts or continues a series. */
const isSeriesInput = (input: EventInput): input is SeriesInput => input.repeat !== null;

/** Describes a validated edit of an event that was found. */
interface SaveChangeParams extends EventServiceParams {
  readonly target: EventTarget;
  readonly change: EventChange;
  readonly tagIds: readonly string[];
}

/**
 * Applies an edit according to its scope and whether the event repeats; `false` when the stored
 * rows no longer matched what was read.
 */
const saveChange = async ({
  database,
  now,
  target: { event, series },
  change,
  tagIds,
}: SaveChangeParams): Promise<boolean> => {
  if (change.scope === EventScope.One) {
    return saveSingleEvent({ database, event, details: change.event, tagIds, now });
  }
  const input = change.event;
  if (series === null) {
    return isSeriesInput(input)
      ? convertToSeries({ database, event, input, tagIds, now })
      : saveSingleEvent({ database, event, details: input, tagIds, now });
  }
  return isSeriesInput(input)
    ? replaceLaterDays({ database, event, series, input, tagIds, now })
    : detachSeriesDay({ database, event, series, details: input, tagIds, now });
};

/** Describes a removal of an event that was found. */
interface RemoveTargetParams extends EventServiceParams {
  readonly target: EventTarget;
  readonly scope: EventScope;
}

/** Removes an event according to its scope and whether it repeats. */
const removeTarget = async ({
  database,
  now,
  target: { event, series },
  scope,
}: RemoveTargetParams): Promise<boolean> => {
  if (series === null) {
    return removeSingleEvent({ database, event });
  }
  return scope === EventScope.One
    ? removeSeriesDay({ database, event, series })
    : removeLaterDays({ database, series, now });
};

/** Builds the documented Events service on top of the D1 database abstraction. */
export const eventServiceFactory = (serviceParams: EventServiceParams): EventsService => {
  const { database, userId, now } = serviceParams;

  /** Creates unknown labels before the write, so both event kinds can link them by id. */
  const resolveTagIds = async (labels: readonly string[]): Promise<readonly string[]> =>
    (await resolveTags({ database, userId, labels })).map((tag) => tag.id);

  return {
    find: async ({ from, to, tags }) => {
      const requiredTagIds = await findLabelTagIds({ database, userId, labels: tags });
      if (!requiredTagIds.ok) {
        return [];
      }
      await createMissingEvents({ database, userId, rangeEnd: to, now });
      return readCalendarEvents({
        database,
        condition: and(
          eq(events.userId, userId),
          lt(events.startsAt, to),
          gt(events.endsAt, from),
          hasAllTagsCondition({
            linkRecordColumn: eventTags.eventId,
            linkTable: eventTags,
            linkTagColumn: eventTags.tagId,
            recordIdColumn: events.id,
            tagIds: requiredTagIds.value,
          }),
        ),
      });
    },

    get: async (id) => {
      const [found] = await readCalendarEvents({
        database,
        condition: and(eq(events.id, id), eq(events.userId, userId)),
      });
      return found ?? null;
    },

    create: async (input) => {
      const tagIds = await resolveTagIds(input.tags);
      if (isSeriesInput(input)) {
        await insertSeries({ database, userId, input, tagIds, now });
      } else {
        await insertSingleEvent({ database, userId, details: input, tagIds, now });
      }
      return { startsAt: input.startsAt };
    },

    update: async ({ id, change }) => {
      const target = await readEventTarget({ database, userId, id });
      if (target === null) {
        return failEvent(EventError.NotFound);
      }
      const tagIds = await resolveTagIds(change.event.tags);
      const wasSaved = await saveChange({ ...serviceParams, target, change, tagIds });
      if (wasSaved) {
        return success({ startsAt: change.event.startsAt });
      }
      const isPlainUpdate =
        change.scope === EventScope.One || (target.series === null && change.event.repeat === null);
      return failEvent(isPlainUpdate ? EventError.NotFound : EventError.Conflict);
    },

    remove: async ({ id, scope }) => {
      const target = await readEventTarget({ database, userId, id });
      if (target === null) {
        return failEvent(EventError.NotFound);
      }
      const wasRemoved = await removeTarget({ ...serviceParams, target, scope });
      if (wasRemoved) {
        return success({ id });
      }
      const isStaleSeries = target.series !== null && scope === EventScope.ThisAndLater;
      return failEvent(isStaleSeries ? EventError.Conflict : EventError.NotFound);
    },
  };
};
