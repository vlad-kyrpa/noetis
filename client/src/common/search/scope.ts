import type { SearchForScopeParams, SearchQuery, SearchScope } from './types';

// Scope of a search run with no view open; each area shows it on its own results page.
export const GLOBAL_SEARCH_SCOPE: SearchScope = 'global';

/** Returns the active search only where it was submitted, so it never filters another view. */
export const searchForScope = ({ active, scope }: SearchForScopeParams): SearchQuery | null =>
  active !== null && active.scope === scope ? active.query : null;
