import { useCallback } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router-dom';
import { GLOBAL_SEARCH_SCOPE } from '../../../common/search/scope';
import type { ScopedSearchState, SearchScope } from '../../../common/search/types';
import { useScopedSearch } from '../../../common/search/useScopedSearch';
import { routes } from '../../../routes';
import { matchExpenseViewId } from '../views/expense-path';

/**
 * True on `/expenses/:expenseId`. The pattern alone also matches the static `search` and `new`
 * siblings, so those are ruled out first.
 */
export function useIsExpenseDetailsOpen(): boolean {
  const detailsMatch = useMatch(routes.expenses.details);
  const searchMatch = useMatch(routes.expenses.search);
  const createMatch = useMatch(routes.expenses.create);

  const isDetailsPattern = detailsMatch !== null;
  const isStaticSibling = searchMatch !== null || createMatch !== null;

  return isDetailsPattern && !isStaticSibling;
}

// Where a search submitted right now applies: the open view, the global results page, or
// `null` when no view is open (`/expenses`, the create view form).
function useCurrentExpenseSearchScope(): SearchScope | null {
  const searchMatch = useMatch(routes.expenses.search);
  const { pathname } = useLocation();

  return searchMatch === null ? matchExpenseViewId(pathname) : GLOBAL_SEARCH_SCOPE;
}

/**
 * The expenses search. Opening a record or the view's edit form is neutral: going back to the
 * same list keeps its search. A submit with no view open shows the results and their totals on
 * `/expenses/search`.
 */
export function useExpenseSearch(): ScopedSearchState {
  const navigate = useNavigate();
  const currentScope = useCurrentExpenseSearchScope();
  const isExpenseDetailsOpen = useIsExpenseDetailsOpen();

  const isViewEditOpen = useMatch(routes.expenses.editView) !== null;

  const openSearchResults = useCallback((): void => {
    void navigate(routes.expenses.search);
  }, [navigate]);

  return useScopedSearch({
    currentScope,
    isScopeChangeIgnored: isExpenseDetailsOpen || isViewEditOpen,
    onUnscopedSearch: openSearchResults,
  });
}
