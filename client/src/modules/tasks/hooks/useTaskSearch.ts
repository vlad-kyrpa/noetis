import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ScopedSearchState } from '../../../common/search/types';
import { useScopedSearch } from '../../../common/search/useScopedSearch';
import { routes } from '../../../routes';
import { useCurrentSearchScope } from './useCurrentSearchScope';
import { useIsTaskDetailsOpen } from './useIsTaskDetailsOpen';

/**
 * The tasks search. Opening a task's details is neutral: going back to the same list keeps its
 * search. A submit with no view open shows the results on `/tasks/search`.
 */
export function useTaskSearch(): ScopedSearchState {
  const navigate = useNavigate();
  const currentScope = useCurrentSearchScope();
  const isTaskDetailsOpen = useIsTaskDetailsOpen();

  const openSearchResults = useCallback((): void => {
    void navigate(routes.tasks.search);
  }, [navigate]);

  return useScopedSearch({
    currentScope,
    isScopeChangeIgnored: isTaskDetailsOpen,
    onUnscopedSearch: openSearchResults,
  });
}
