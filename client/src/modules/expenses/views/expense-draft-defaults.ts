import type { ExpenseDraftDefaults, ResolveExpenseDraftDefaultsParams } from '../types';
import { matchExpenseViewId } from './expense-path';

// Only used to split a same-app path into pathname and query; never requested.
const PARSING_ORIGIN = 'https://app.invalid';
const NO_DRAFT_DEFAULTS: ExpenseDraftDefaults = { tags: [] };

/**
 * Prefills a new record from the list it was created from, so it shows up there: a saved view
 * adds its tags. Periods need nothing, since a new record is always dated now.
 */
export const resolveExpenseDraftDefaults = ({
  returnTo,
  views,
}: ResolveExpenseDraftDefaultsParams): ExpenseDraftDefaults => {
  if (returnTo === null) {
    return NO_DRAFT_DEFAULTS;
  }

  const viewId = matchExpenseViewId(new URL(returnTo, PARSING_ORIGIN).pathname);
  const savedView = views.find((view) => view.id === viewId);

  return savedView === undefined ? NO_DRAFT_DEFAULTS : { tags: savedView.tags };
};
