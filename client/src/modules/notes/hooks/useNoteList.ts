import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { notesClientModule } from '../api/notes-client';
import type { NoteListQuery, NoteListState, NoteSummary, UseNoteListParams } from '../types';

const NO_NOTES: readonly NoteSummary[] = [];

/**
 * Loads the notes one view or search shows. Callers memoize the query, so typing elsewhere never
 * refetches; while reloading, the previous notes stay on screen.
 * Side effects: requests notes whenever the query, the submission or a reload changes.
 */
export function useNoteList({ query, submission }: UseNoteListParams): NoteListState {
  const notesClient = useModuleClient(notesClientModule);
  const loadNotes = useCallback(
    (listQuery: NoteListQuery): BackendResult<readonly NoteSummary[]> =>
      notesClient.list(listQuery),
    [notesClient],
  );
  const { value, ...noteListLoad } = useQueryLoad({
    emptyValue: NO_NOTES,
    load: loadNotes,
    query,
    submission,
  });

  return { ...noteListLoad, notes: value };
}
