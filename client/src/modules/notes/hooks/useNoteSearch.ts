import { useCallback } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import type { ScopedSearchState } from '../../../common/search/types';
import { useScopedSearch } from '../../../common/search/useScopedSearch';
import { routes } from '../../../routes';
import { useCurrentNoteSearchScope } from './useCurrentNoteSearchScope';
import { useIsNoteDetailsOpen } from './useIsNoteDetailsOpen';

/**
 * The notes search. Opening a note or the view's edit form is neutral: going back to the same
 * list keeps its search. A submit with no view open shows the results on `/notes/search`.
 */
export function useNoteSearch(): ScopedSearchState {
  const navigate = useNavigate();
  const currentScope = useCurrentNoteSearchScope();
  const isNoteDetailsOpen = useIsNoteDetailsOpen();

  const isViewEditOpen = useMatch(routes.notes.editView) !== null;

  const openSearchResults = useCallback((): void => {
    void navigate(routes.notes.search);
  }, [navigate]);

  return useScopedSearch({
    currentScope,
    isScopeChangeIgnored: isNoteDetailsOpen || isViewEditOpen,
    onUnscopedSearch: openSearchResults,
  });
}
