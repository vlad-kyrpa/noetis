import { parseIsoDate, toUtcMidnight } from './iso-date';
import type {
  LocalDateTime,
  ReadZonedDateTimeParams,
  ResolveZonedInstantParams,
  ZonedInstantParams,
} from './types';

// Reads wall-clock fields; `h23` keeps midnight as 00, never 24.
const WALL_CLOCK_FORMAT: Omit<Intl.DateTimeFormatOptions, 'timeZone'> = {
  day: 'numeric',
  hour: 'numeric',
  hourCycle: 'h23',
  minute: 'numeric',
  month: 'numeric',
  second: 'numeric',
  year: 'numeric',
};
const MONTH_NUMBER_TO_INDEX = 1;
const MILLISECONDS_PER_SECOND = 1000;
// Only digits are read back, so any locale with Latin digits works; en-US guarantees them.
const WALL_CLOCK_LOCALE = 'en-US';
const TIME_OF_DAY_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const MILLISECONDS_PER_MINUTE = 60 * MILLISECONDS_PER_SECOND;
const MILLISECONDS_PER_DAY = 24 * 60 * MILLISECONDS_PER_MINUTE;
const MINUTES_PER_HOUR = 60;
// Positions of `YYYY-MM-DD` and `HH:mm` inside an ISO 8601 instant.
const ISO_DATE_END = 10;
const ISO_TIME_START = 11;
const ISO_TIME_END = 16;

interface ZoneOffsetParams {
  readonly instant: number;
  readonly timeZone: string;
}

// How far a time zone's wall clock runs ahead of UTC at one instant, in milliseconds.
const readZoneOffset = ({ instant, timeZone }: ZoneOffsetParams): number => {
  const parts = new Intl.DateTimeFormat(WALL_CLOCK_LOCALE, { ...WALL_CLOCK_FORMAT, timeZone })
    .formatToParts(new Date(instant))
    .reduce<Readonly<Record<string, number>>>(
      (fields, part) => ({ ...fields, [part.type]: Number(part.value) }),
      {},
    );
  const { day = 0, hour = 0, minute = 0, month = 0, second = 0, year = 0 } = parts;
  const wallClockAsUtc = Date.UTC(year, month - MONTH_NUMBER_TO_INDEX, day, hour, minute, second);
  const wholeSecondInstant = instant - (instant % MILLISECONDS_PER_SECOND);

  return wallClockAsUtc - wholeSecondInstant;
};

interface ResolveWallClockParams {
  // The wall-clock reading, written as if it were a UTC instant.
  readonly wallClockAsUtc: number;
  readonly timeZone: string;
}

// The offsets a day either side are the ones in force before and after any clock change near the
// reading. A repeated reading takes its earlier instant; a skipped one moves forward by the jump.
const resolveWallClock = ({ timeZone, wallClockAsUtc }: ResolveWallClockParams): Date => {
  const offsetBefore = readZoneOffset({
    instant: wallClockAsUtc - MILLISECONDS_PER_DAY,
    timeZone,
  });
  const offsetAfter = readZoneOffset({ instant: wallClockAsUtc + MILLISECONDS_PER_DAY, timeZone });
  const matchingInstants = [offsetBefore, offsetAfter]
    .filter((offset) => readZoneOffset({ instant: wallClockAsUtc - offset, timeZone }) === offset)
    .map((offset) => wallClockAsUtc - offset);

  return new Date(
    matchingInstants.length === 0 ? wallClockAsUtc - offsetBefore : Math.min(...matchingInstants),
  );
};

/** The first instant of a calendar day in a time zone, also when its midnight is skipped. */
export const startOfZonedDay = ({ date, timeZone }: ZonedInstantParams): Date =>
  resolveWallClock({ timeZone, wallClockAsUtc: toUtcMidnight(date).getTime() });

/**
 * The instant a local date and `HH:mm` time stand for, or `undefined` for a malformed time.
 * A skipped time moves forward by the clock jump; a repeated one means its first occurrence.
 */
export const resolveZonedInstant = ({
  date,
  time,
  timeZone,
}: ResolveZonedInstantParams): Date | undefined => {
  if (!TIME_OF_DAY_PATTERN.test(time)) {
    return undefined;
  }

  const [hours, minutes] = time.split(':').map(Number);
  const timeOfDay = (hours * MINUTES_PER_HOUR + minutes) * MILLISECONDS_PER_MINUTE;

  return resolveWallClock({
    timeZone,
    wallClockAsUtc: toUtcMidnight(date).getTime() + timeOfDay,
  });
};

/** The local date and `HH:mm` time an instant shows in a time zone. */
export const readZonedDateTime = ({
  instant,
  timeZone,
}: ReadZonedDateTimeParams): LocalDateTime => {
  const offset = readZoneOffset({ instant: instant.getTime(), timeZone });
  const wallClock = new Date(instant.getTime() + offset).toISOString();
  const date = parseIsoDate(wallClock.slice(0, ISO_DATE_END));

  if (date === undefined) {
    throw new Error(`No calendar day for instant: ${instant.toISOString()}`);
  }

  return { date, time: wallClock.slice(ISO_TIME_START, ISO_TIME_END) };
};
