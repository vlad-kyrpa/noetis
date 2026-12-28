import { CacheKey } from '../../../common/api/types';
import { LINKED_RECORD_CACHE_KEYS } from '../../../common/http-cache/cache-key-groups';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { NotesClient } from '../types';
import { decodeNote, decodeNoteSummaryPage } from './decoders';
import { toNoteHttpQuery } from './note-list-http-query';
import { validateNoteInput } from './validators';

const NOTES_MODULE_PATH = '/notes';
const NOTES_ROOT = '';

// Binds note endpoints to a pre-authorised backend client; tokens and parsing live there.
const createNotesClient = (client: BackendClient): NotesClient => ({
  create: (input) =>
    client.post({
      body: input,
      clearCacheKeys: LINKED_RECORD_CACHE_KEYS,
      decode: decodeNote,
      path: NOTES_ROOT,
      validator: validateNoteInput,
    }),
  // Reads one note for its details page.
  get: (id) =>
    client.get({ cacheKey: CacheKey.Notes, decode: decodeNote, path: encodeURIComponent(id) }),
  // Reads one page of notes; the cursor continues a previous page.
  list: ({ cursor, query }) =>
    client.get({
      cacheKey: CacheKey.Notes,
      decode: decodeNoteSummaryPage,
      path: NOTES_ROOT,
      query: { ...toNoteHttpQuery(query), cursor },
    }),
  update: ({ id, input }) =>
    client.put({
      body: input,
      clearCacheKeys: LINKED_RECORD_CACHE_KEYS,
      decode: decodeNote,
      path: encodeURIComponent(id),
      validator: validateNoteInput,
    }),
});

// Use with `useModuleClient(notesClientModule)` inside components and hooks.
export const notesClientModule: ModuleClientDefinition<NotesClient> = {
  create: createNotesClient,
  modulePath: NOTES_MODULE_PATH,
};
