import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useRecordLoad } from '../../../common/load-state/useRecordLoad';
import { notesClientModule } from '../api/notes-client';
import type { Note, NoteDetailsState, NoteId } from '../types';

/**
 * Loads one note for the details page, with "not found" told apart from retryable failures.
 * Side effects: requests the note whenever the id changes or `reload` is called.
 */
export function useNote(noteId: NoteId): NoteDetailsState {
  const notesClient = useModuleClient(notesClientModule);
  const loadNote = useCallback(
    (id: NoteId): BackendResult<Note> => notesClient.get(id),
    [notesClient],
  );
  const { record, replaceRecord, ...noteLoad } = useRecordLoad({ id: noteId, load: loadNote });

  return { ...noteLoad, note: record, replaceNote: replaceRecord };
}
