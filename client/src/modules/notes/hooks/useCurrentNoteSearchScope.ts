import { useLocation, useMatch } from 'react-router-dom';
import { GLOBAL_SEARCH_SCOPE } from '../../../common/search/scope';
import type { SearchScope } from '../../../common/search/types';
import { routes } from '../../../routes';
import { matchNoteViewId } from '../views/note-path';

/**
 * Where a search submitted right now applies: the open view, the global results page, or
 * `null` when no view is open (`/notes`, the create view form).
 */
export function useCurrentNoteSearchScope(): SearchScope | null {
  const searchMatch = useMatch(routes.notes.search);
  const { pathname } = useLocation();

  return searchMatch === null ? matchNoteViewId(pathname) : GLOBAL_SEARCH_SCOPE;
}
