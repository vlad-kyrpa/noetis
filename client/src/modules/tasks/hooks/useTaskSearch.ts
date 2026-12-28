import { useCallback } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import type { ScopedSearchState } from '../../../common/search/types';
import { useScopedSearch } from '../../../common/search/useScopedSearch';
import { routes } from '../../../routes';
import { useCurrentSearchScope } from './useCurrentSearchScope';
import { useIsTaskDetailsOpen } from './useIsTaskDetailsOpen';

/**
 * The tasks search. Opening a task's details or the view's edit form is neutral: going back to
 * the same list keeps its search. A submit with no view open shows the results on
 * `/tasks/search`.
 */
export function useTaskSearch(): ScopedSearchState {
  const navigate = useNavigate();
  const currentScope = useCurrentSearchScope();
  const isTaskDetailsOpen = useIsTaskDetailsOpen();

  const isViewEditOpen = useMatch(routes.tasks.editView) !== null;

  const openSearchResults = useCallback((): void => {
    void navigate(routes.tasks.search);
  }, [navigate]);

  return useScopedSearch({
    currentScope,
    isScopeChangeIgnored: isTaskDetailsOpen || isViewEditOpen,
    onUnscopedSearch: openSearchResults,
  });
}
