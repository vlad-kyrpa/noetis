import { toUtcMidnight } from './iso-date';
import type { ZonedInstantParams } from './types';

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

/**
 * The instant a calendar day starts in a time zone. The offset is read twice because the first
 * guess may sit on the other side of a DST change than the day's real midnight.
 */
export const startOfZonedDay = ({ date, timeZone }: ZonedInstantParams): Date => {
  const utcMidnight = toUtcMidnight(date).getTime();
  const firstGuess = utcMidnight - readZoneOffset({ instant: utcMidnight, timeZone });

  return new Date(utcMidnight - readZoneOffset({ instant: firstGuess, timeZone }));
};
