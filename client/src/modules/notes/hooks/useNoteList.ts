import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { PagedLoadState } from '../../../common/load-state/types';
import { usePagedLoad } from '../../../common/load-state/usePagedLoad';
import { notesClientModule } from '../api/notes-client';
import type { NoteSummary, UseNoteListParams } from '../types';

/**
 * Loads the notes one view or search shows, page by page. Callers memoize the query, so typing
 * elsewhere never refetches; while reloading, the previous notes stay on screen.
 * Side effects: requests notes whenever the query, the submission or a reload changes.
 */
export function useNoteList({ query, submission }: UseNoteListParams): PagedLoadState<NoteSummary> {
  const notesClient = useModuleClient(notesClientModule);

  return usePagedLoad({ load: notesClient.list, query, submission });
}
