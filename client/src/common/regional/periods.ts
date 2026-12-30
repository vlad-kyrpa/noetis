import { addDays, addMonths, startOfMonth } from './iso-date';
import type { CalendarPeriodDefinition } from './types';
import { DAYS_IN_WEEK, startOfWeek } from './weeks';

/** The regional week, as every area with a week view steps and titles it. */
export const WEEK_PERIOD_DEFINITION: CalendarPeriodDefinition = {
  nextLabel: 'Next week',
  previousLabel: 'Previous week',
  snap: ({ date, firstDayOfWeek }) => startOfWeek({ date, firstDayOfWeek }),
  step: ({ anchor, steps }) => addDays({ date: anchor, days: steps * DAYS_IN_WEEK }),
  titleFormat: { day: 'numeric', month: 'short', year: 'numeric' },
};

/** The calendar month, as every area with a month view steps and titles it. */
export const MONTH_PERIOD_DEFINITION: CalendarPeriodDefinition = {
  nextLabel: 'Next month',
  previousLabel: 'Previous month',
  snap: ({ date }) => startOfMonth(date),
  step: ({ anchor, steps }) => addMonths({ date: anchor, months: steps }),
  titleFormat: { month: 'long', year: 'numeric' },
};
