import { Weekday } from './types';
import type {
  AddDaysParams,
  AddMonthsParams,
  AddYearsParams,
  DateRange,
  FirstDayOfMonthParams,
  IsoDate,
} from './types';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_LENGTH = 10;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const UTC_MIDNIGHT_SUFFIX = 'T00:00:00.000Z';
// `Date#getUTCDay` counts Sunday as 0; ISO weekdays count it as 7.
const JS_SUNDAY = 0;

// Reads the calendar day a UTC instant falls on.
const formatUtcDay = (instant: Date): string => instant.toISOString().slice(0, ISO_DATE_LENGTH);

/** Turns a day into its UTC midnight, so day arithmetic never meets a DST shift. */
export const toUtcMidnight = (date: IsoDate): Date => new Date(`${date}${UTC_MIDNIGHT_SUFFIX}`);

/** Accepts only real calendar days: the pattern rejects shapes, the round trip rejects `02-30`. */
export const parseIsoDate = (candidate: string): IsoDate | undefined => {
  if (!ISO_DATE_PATTERN.test(candidate)) {
    return undefined;
  }

  const instant = new Date(`${candidate}${UTC_MIDNIGHT_SUFFIX}`);
  const isRealDay = !Number.isNaN(instant.getTime()) && formatUtcDay(instant) === candidate;

  return isRealDay ? (candidate as IsoDate) : undefined;
};

/** Steps a day forward or back in UTC, so DST transitions can never skip or repeat a day. */
export const addDays = ({ date, days }: AddDaysParams): IsoDate =>
  formatUtcDay(new Date(toUtcMidnight(date).getTime() + days * MILLISECONDS_PER_DAY)) as IsoDate;

/** Counts the days of an inclusive range. */
export const countDaysBetween = ({ from, until }: DateRange): number =>
  (toUtcMidnight(until).getTime() - toUtcMidnight(from).getTime()) / MILLISECONDS_PER_DAY + 1;

/** The same day of an earlier year; 29 February becomes 1 March where that year has none. */
export const subtractYears = ({ date, years }: AddYearsParams): IsoDate => {
  const instant = toUtcMidnight(date);
  const earlier = new Date(
    Date.UTC(instant.getUTCFullYear() - years, instant.getUTCMonth(), instant.getUTCDate()),
  );

  return formatUtcDay(earlier) as IsoDate;
};

/** Gives the ISO weekday of a day, independent of the viewer's time zone. */
export const weekdayOf = (date: IsoDate): Weekday => {
  const jsWeekday = toUtcMidnight(date).getUTCDay();

  return jsWeekday === JS_SUNDAY ? Weekday.Sunday : jsWeekday;
};

const MONTHS_IN_YEAR = 12;
const FIRST_DAY_OF_MONTH = 1;
const FIRST_MONTH_INDEX = 0;

const NO_MONTHS = 0;

// The first day of a month; `Date.UTC` rolls a month index past 11 or below 0 into other years.
const firstDayOfMonth = ({ monthIndex, year }: FirstDayOfMonthParams): IsoDate => {
  const firstDay = formatUtcDay(new Date(Date.UTC(year, monthIndex, FIRST_DAY_OF_MONTH)));

  // Safe: `formatUtcDay` of a real instant always yields a valid `YYYY-MM-DD` calendar day.
  return firstDay as IsoDate;
};

/** Steps whole months from the first of a day's month, so day 31 never spills into the next. */
export const addMonths = ({ date, months }: AddMonthsParams): IsoDate => {
  const instant = toUtcMidnight(date);

  return firstDayOfMonth({
    monthIndex: instant.getUTCMonth() + months,
    year: instant.getUTCFullYear(),
  });
};

/** Snaps a day to the first of its month. */
export const startOfMonth = (date: IsoDate): IsoDate => addMonths({ date, months: NO_MONTHS });

/** Snaps a day to the first of January of its year. */
export const startOfYear = (date: IsoDate): IsoDate =>
  firstDayOfMonth({ monthIndex: FIRST_MONTH_INDEX, year: toUtcMidnight(date).getUTCFullYear() });

/** Steps whole years as twelve months, from the first of a day's month. */
export const addYears = ({ date, years }: AddYearsParams): IsoDate =>
  addMonths({ date, months: years * MONTHS_IN_YEAR });
