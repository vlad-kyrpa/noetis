import {
  addDays,
  addMonths,
  addYears,
  parseIsoDate,
  startOfMonth,
  startOfYear,
  toUtcMidnight,
} from '../../../common/regional/iso-date';
import { DAYS_IN_WEEK, startOfWeek } from '../../../common/regional/weeks';
import { startOfZonedDay } from '../../../common/regional/zoned-time';
import type { BuiltInViewLink } from '../../views/types';
import { ExpenseBuiltInViewId, ExpenseSelectionKind } from '../types';
import type {
  ExpenseListQuery,
  ExpenseBuiltInViewDefinition,
  ExpensePeriodDefinition,
  ExpensePeriodQueryParams,
  ExpensePeriodSelection,
  ExpensePeriodViewId,
  ExpenseViewSelection,
  FormatExpensePeriodTitleParams,
  ResolveExpenseSelectionParams,
  SelectionExpenseListQueryParams,
  ShiftExpensePeriodParams,
} from '../types';

// Anchors are UTC-midnight days, so titles are formatted in UTC to show the same day.
const TITLE_TIME_ZONE = 'UTC';
// The backend bound is inclusive, so a period ends one millisecond before the next one starts.
const INCLUSIVE_END_OFFSET_MS = 1;
const ONE_PERIOD = 1;

// Every built-in view as the shared views list shows it; All comes after the periods.
const EXPENSE_BUILT_IN_VIEWS: Readonly<Record<ExpenseBuiltInViewId, ExpenseBuiltInViewDefinition>> =
  {
    [ExpenseBuiltInViewId.Day]: { label: 'Day', order: 0 },
    [ExpenseBuiltInViewId.Week]: { label: 'Week', order: 1 },
    [ExpenseBuiltInViewId.Month]: { label: 'Month', order: 2 },
    [ExpenseBuiltInViewId.Year]: { label: 'Year', order: 3 },
    [ExpenseBuiltInViewId.All]: { label: 'All expenses', order: 4 },
  };

/** The label of the built-in All view, used as its panel title. */
export const ALL_EXPENSES_LABEL = EXPENSE_BUILT_IN_VIEWS[ExpenseBuiltInViewId.All].label;

// Every built-in period: how ◀ / ▶ move and how its title reads.
export const EXPENSE_PERIOD_DEFINITIONS: Readonly<
  Record<ExpensePeriodViewId, ExpensePeriodDefinition>
> = {
  [ExpenseBuiltInViewId.Day]: {
    nextLabel: 'Next day',
    previousLabel: 'Previous day',
    snap: ({ date }) => date,
    step: ({ anchor, steps }) => addDays({ date: anchor, days: steps }),
    titleFormat: { day: 'numeric', month: 'short', weekday: 'long', year: 'numeric' },
  },
  [ExpenseBuiltInViewId.Week]: {
    nextLabel: 'Next week',
    previousLabel: 'Previous week',
    snap: ({ date, firstDayOfWeek }) => startOfWeek({ date, firstDayOfWeek }),
    step: ({ anchor, steps }) => addDays({ date: anchor, days: steps * DAYS_IN_WEEK }),
    titleFormat: { day: 'numeric', month: 'short', year: 'numeric' },
  },
  [ExpenseBuiltInViewId.Month]: {
    nextLabel: 'Next month',
    previousLabel: 'Previous month',
    snap: ({ date }) => startOfMonth(date),
    step: ({ anchor, steps }) => addMonths({ date: anchor, months: steps }),
    titleFormat: { month: 'long', year: 'numeric' },
  },
  [ExpenseBuiltInViewId.Year]: {
    nextLabel: 'Next year',
    previousLabel: 'Previous year',
    snap: ({ date }) => startOfYear(date),
    step: ({ anchor, steps }) => addYears({ date: anchor, years: steps }),
    titleFormat: { year: 'numeric' },
  },
};

const EXPENSE_BUILT_IN_VIEW_IDS: ReadonlySet<string> = new Set(Object.values(ExpenseBuiltInViewId));

/** Tells a reserved built-in route id apart from a saved view's UUID. */
export const isExpenseBuiltInViewId = (viewId: string): viewId is ExpenseBuiltInViewId =>
  EXPENSE_BUILT_IN_VIEW_IDS.has(viewId);

// The built-ins as the shared views list shows them, in display order.
export const ORDERED_EXPENSE_BUILT_IN_VIEWS: readonly BuiltInViewLink[] = Object.values(
  ExpenseBuiltInViewId,
)
  .map((id) => ({ id, ...EXPENSE_BUILT_IN_VIEWS[id] }))
  .sort((left, right) => left.order - right.order)
  .map(({ id, label }) => ({ id, label }));

/**
 * Maps the route's view id and `?date=` to a selection. All ignores the date; for a period a
 * missing or invalid date falls back to regional today, snapped to the start of the period. Any
 * other id is a saved view.
 */
export const resolveExpenseSelection = ({
  dateParam,
  firstDayOfWeek,
  today,
  viewId,
}: ResolveExpenseSelectionParams): ExpenseViewSelection => {
  if (!isExpenseBuiltInViewId(viewId)) {
    return { kind: ExpenseSelectionKind.Custom, viewId };
  }

  if (viewId === ExpenseBuiltInViewId.All) {
    return { kind: ExpenseSelectionKind.All };
  }

  const date = (dateParam === null ? undefined : parseIsoDate(dateParam)) ?? today;
  const anchor = EXPENSE_PERIOD_DEFINITIONS[viewId].snap({ date, firstDayOfWeek });

  return { kind: ExpenseSelectionKind.Period, period: { anchor, kind: viewId } };
};

/** Moves a period one step back or forward, keeping it anchored on its first day. */
export const shiftExpensePeriod = ({
  direction,
  period,
}: ShiftExpensePeriodParams): ExpensePeriodSelection => ({
  anchor: EXPENSE_PERIOD_DEFINITIONS[period.kind].step({ anchor: period.anchor, steps: direction }),
  kind: period.kind,
});

/** The instants a period covers in the regional time zone, as the backend's inclusive bounds. */
export const toPeriodExpenseListQuery = ({
  period,
  timeZone,
}: ExpensePeriodQueryParams): ExpenseListQuery => {
  const nextAnchor = EXPENSE_PERIOD_DEFINITIONS[period.kind].step({
    anchor: period.anchor,
    steps: ONE_PERIOD,
  });
  const from = startOfZonedDay({ date: period.anchor, timeZone });
  const nextStart = startOfZonedDay({ date: nextAnchor, timeZone });

  return {
    from: from.toISOString(),
    to: new Date(nextStart.getTime() - INCLUSIVE_END_OFFSET_MS).toISOString(),
  };
};

// All asks for every record, so its query has no filter.
const ALL_EXPENSES_QUERY: ExpenseListQuery = {};

/** What one open view asks the backend for: a period's range, nothing for All, or a view's id. */
export const toSelectionExpenseListQuery = ({
  selection,
  timeZone,
}: SelectionExpenseListQueryParams): ExpenseListQuery => {
  if (selection.kind === ExpenseSelectionKind.Custom) {
    return { viewId: selection.viewId };
  }

  if (selection.kind === ExpenseSelectionKind.All) {
    return ALL_EXPENSES_QUERY;
  }

  return toPeriodExpenseListQuery({ period: selection.period, timeZone });
};

/** Formats the period header: "Saturday, 7 Nov 2026", "2 – 8 Nov 2026", "November 2026", "2026". */
export const formatExpensePeriodTitle = ({
  locale,
  period,
}: FormatExpensePeriodTitleParams): string => {
  const { step, titleFormat } = EXPENSE_PERIOD_DEFINITIONS[period.kind];
  const formatter = new Intl.DateTimeFormat(locale, { ...titleFormat, timeZone: TITLE_TIME_ZONE });
  const lastDay = addDays({ date: step({ anchor: period.anchor, steps: ONE_PERIOD }), days: -1 });

  return period.kind === ExpenseBuiltInViewId.Week
    ? formatter.formatRange(toUtcMidnight(period.anchor), toUtcMidnight(lastDay))
    : formatter.format(toUtcMidnight(period.anchor));
};
