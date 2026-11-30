import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { NotesClient } from '../types';
import { decodeNote, decodeNoteSummaryList } from './decoders';
import { toNoteHttpQuery } from './note-list-http-query';
import { validateNoteInput } from './validators';

const NOTES_MODULE_PATH = '/notes';
const NOTES_ROOT = '';

// Binds note endpoints to a pre-authorised backend client; tokens and parsing live there.
const createNotesClient = (client: BackendClient): NotesClient => ({
  create: (input) =>
    client.post({
      body: input,
      decode: decodeNote,
      path: NOTES_ROOT,
      validator: validateNoteInput,
    }),
  get: (id) => client.get({ decode: decodeNote, path: encodeURIComponent(id) }),
  list: (query) =>
    client.get({ decode: decodeNoteSummaryList, path: NOTES_ROOT, query: toNoteHttpQuery(query) }),
  update: ({ id, input }) =>
    client.put({
      body: input,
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
