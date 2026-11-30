import type { SearchQuery } from '../../../common/search/types';
import type { ExpenseListQuery, MergeExpenseListQueriesParams } from '../types';

/** Maps a parsed search to record filters: text matches the description, tags must all be present. */
export const toSearchExpenseListQuery = ({ tags, text }: SearchQuery): ExpenseListQuery => ({
  ...(text === null ? {} : { text }),
  ...(tags.length === 0 ? {} : { tags }),
});

/**
 * Narrows a view by a search: the view contributes its range or id, the search its text and
 * tags, and the backend ANDs them all.
 */
export const mergeExpenseListQueries = ({
  search,
  view,
}: MergeExpenseListQueriesParams): ExpenseListQuery =>
  search === null ? view : { ...view, ...search };
