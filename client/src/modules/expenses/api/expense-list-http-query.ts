import type { HttpQuery } from '../../../common/api/types';
import type { ExpenseListQuery } from '../types';

// Tag labels cannot contain commas (the search syntax rejects them), so joining is lossless.
const TAG_QUERY_SEPARATOR = ',';

/** Serializes a list or summary query to scalar query values; absent fields are left out. */
export const toExpenseHttpQuery = ({
  from,
  tags,
  text,
  to,
  viewId,
}: ExpenseListQuery): HttpQuery => ({
  from,
  tags: tags === undefined || tags.length === 0 ? undefined : tags.join(TAG_QUERY_SEPARATOR),
  text,
  to,
  viewId,
});
