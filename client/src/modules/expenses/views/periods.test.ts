import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { toIsoDate } from '../../../common/regional/iso-date-fixtures';
import { PeriodDirection, Weekday } from '../../../common/regional/types';
import { ExpenseBuiltInViewId, ExpenseSelectionKind } from '../types';
import type { ExpensePeriodViewId, ExpenseViewSelection } from '../types';
import {
  EXPENSE_PERIOD_DEFINITIONS,
  formatExpensePeriodTitle,
  resolveExpenseSelection,
  shiftExpensePeriod,
  toPeriodExpenseListQuery,
} from './periods';

interface PeriodExpectation {
  readonly anchor: string;
  readonly labels: readonly string[];
  readonly next: string;
  readonly previous: string;
  readonly title: string;
}

const WEDNESDAY = toIsoDate('2026-11-04');

const PERIOD_EXPECTATIONS: Readonly<Record<ExpensePeriodViewId, PeriodExpectation>> = {
  [ExpenseBuiltInViewId.Day]: {
    anchor: '2026-11-04',
    labels: ['Previous day', 'Next day'],
    next: '2026-11-05',
    previous: '2026-11-03',
    title: 'Wednesday, 4 Nov 2026',
  },
  [ExpenseBuiltInViewId.Week]: {
    anchor: '2026-11-02',
    labels: ['Previous week', 'Next week'],
    next: '2026-11-09',
    previous: '2026-10-26',
    title: '2\u2009–\u20098 Nov 2026',
  },
  [ExpenseBuiltInViewId.Month]: {
    anchor: '2026-11-01',
    labels: ['Previous month', 'Next month'],
    next: '2026-12-01',
    previous: '2026-10-01',
    title: 'November 2026',
  },
  [ExpenseBuiltInViewId.Year]: {
    anchor: '2026-01-01',
    labels: ['Previous year', 'Next year'],
    next: '2027-01-01',
    previous: '2025-01-01',
    title: '2026',
  },
};

const PERIOD_VIEW_IDS: readonly ExpensePeriodViewId[] = [
  ExpenseBuiltInViewId.Day,
  ExpenseBuiltInViewId.Week,
  ExpenseBuiltInViewId.Month,
  ExpenseBuiltInViewId.Year,
];

// Resolves the period a `?date=2026-11-04` link opens in a Monday-first region.
const selectPeriod = (viewId: ExpensePeriodViewId): ExpenseViewSelection =>
  resolveExpenseSelection({
    dateParam: WEDNESDAY,
    firstDayOfWeek: Weekday.Monday,
    today: toIsoDate('2030-01-01'),
    viewId,
  });

/** Pins how Expenses periods behave, so their definitions can move to common code. */
describe('when an expense period is open', () => {
  for (const kind of PERIOD_VIEW_IDS) {
    const expected = PERIOD_EXPECTATIONS[kind];
    const period = { anchor: toIsoDate(expected.anchor), kind };

    it(`snaps the ${kind} to its first day`, () => {
      assert.deepEqual(selectPeriod(kind), { kind: ExpenseSelectionKind.Period, period });
    });

    it(`steps the ${kind} both ways`, () => {
      const previous = shiftExpensePeriod({ direction: PeriodDirection.Previous, period });
      const next = shiftExpensePeriod({ direction: PeriodDirection.Next, period });

      assert.deepEqual([previous.anchor, next.anchor], [expected.previous, expected.next]);
    });

    it(`names the ${kind} and its steps`, () => {
      const { nextLabel, previousLabel } = EXPENSE_PERIOD_DEFINITIONS[kind];

      assert.deepEqual([previousLabel, nextLabel], expected.labels);
      assert.equal(formatExpensePeriodTitle({ locale: 'en-GB', period }), expected.title);
    });
  }

  it('starts the week on the regional first day', () => {
    const selection = resolveExpenseSelection({
      dateParam: null,
      firstDayOfWeek: Weekday.Sunday,
      today: WEDNESDAY,
      viewId: ExpenseBuiltInViewId.Week,
    });

    assert.deepEqual(selection, {
      kind: ExpenseSelectionKind.Period,
      period: { anchor: '2026-11-01', kind: ExpenseBuiltInViewId.Week },
    });
  });

  it('asks for the instants the week covers across a clock change', () => {
    const period = { anchor: toIsoDate('2026-10-19'), kind: ExpenseBuiltInViewId.Week as const };

    assert.deepEqual(toPeriodExpenseListQuery({ period, timeZone: 'Europe/Kyiv' }), {
      from: '2026-10-18T21:00:00.000Z',
      to: '2026-10-25T21:59:59.999Z',
    });
  });
});
