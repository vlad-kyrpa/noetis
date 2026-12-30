import { CacheKey } from '../../../common/api/types';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { EventsClient } from '../types';
import { decodeEvent, decodeEventList, decodeRemovedEvent, decodeSavedEvent } from './decoders';
import { validateEventInput } from './validators';

const EVENTS_MODULE_PATH = '/events';
const EVENTS_ROOT = '';
const TAGS_QUERY_SEPARATOR = ',';
// A series change can touch any cached range or event.
const CHANGED_CACHE_KEYS: readonly CacheKey[] = [CacheKey.Events];

// Binds the event endpoints to a pre-authorised backend client.
const createEventsClient = (client: BackendClient): EventsClient => ({
  create: ({ earliestRepeatStart, input }) =>
    client.post({
      body: input,
      clearCacheKeys: CHANGED_CACHE_KEYS,
      decode: decodeSavedEvent,
      path: EVENTS_ROOT,
      validator: (body) => validateEventInput({ earliestRepeatStart, input: body }),
    }),
  get: (id) =>
    client.get({ cacheKey: CacheKey.Events, decode: decodeEvent, path: encodeURIComponent(id) }),
  // Reads every event overlapping a range; the range bounds the size, so there are no pages.
  list: ({ from, tags, to }) =>
    client.get({
      cacheKey: CacheKey.Events,
      decode: decodeEventList,
      path: EVENTS_ROOT,
      query: { from, tags: tags.length === 0 ? undefined : tags.join(TAGS_QUERY_SEPARATOR), to },
    }),
  remove: ({ id, scope }) =>
    client.delete({
      body: { scope },
      clearCacheKeys: CHANGED_CACHE_KEYS,
      decode: decodeRemovedEvent,
      path: encodeURIComponent(id),
      validator: () => ({}),
    }),
  update: ({ earliestRepeatStart, id, update }) =>
    client.put({
      body: update,
      clearCacheKeys: CHANGED_CACHE_KEYS,
      decode: decodeSavedEvent,
      path: encodeURIComponent(id),
      validator: ({ event }) => validateEventInput({ earliestRepeatStart, input: event }),
    }),
});

// Use with `useModuleClient(eventsClientModule)` inside components and hooks.
export const eventsClientModule: ModuleClientDefinition<EventsClient> = {
  create: createEventsClient,
  modulePath: EVENTS_MODULE_PATH,
};
