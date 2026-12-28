import { generatePath, matchPath } from 'react-router-dom';
import type { IsoDate } from '../../../common/regional/types';
import { routes } from '../../../routes';
import type { ExpenseId } from '../types';

// The query parameter anchoring a period view, e.g. `/expenses/views/month?date=2026-11-01`.
export const PERIOD_DATE_PARAM = 'date';

/** Builds the route of one expense view; built-in ids and custom UUIDs share the same segment. */
export const createExpenseViewPath = (viewId: string): string =>
  generatePath(routes.expenses.list, { viewId });

/** Builds the route of one record's details page. */
export const createExpenseDetailsPath = (expenseId: ExpenseId): string =>
  generatePath(routes.expenses.details, { expenseId });

/** Builds the query string that moves a period view to another anchor day. */
export const createPeriodSearchParams = (anchor: IsoDate): URLSearchParams =>
  new URLSearchParams({ [PERIOD_DATE_PARAM]: anchor });

/** Reads the open view's id from an expenses pathname; `views/new` is not a view. */
export const matchExpenseViewId = (pathname: string): string | null =>
  matchPath(routes.expenses.createView, pathname) === null
    ? (matchPath(routes.expenses.list, pathname)?.params.viewId ?? null)
    : null;

/** Builds the route of one saved view's edit form. */
export const createExpenseViewEditPath = (viewId: string): string =>
  generatePath(routes.expenses.editView, { viewId });
