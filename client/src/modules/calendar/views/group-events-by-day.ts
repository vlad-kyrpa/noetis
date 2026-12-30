import { addDays, toUtcMidnight } from '../../../common/regional/iso-date';
import { readZonedDateTime, startOfZonedDay } from '../../../common/regional/zoned-time';
import type { EventDay, FormatEventTimeParams, GroupEventsByDayParams } from '../types';

// Day headings are read in UTC because days are UTC midnights.
const DAY_HEADING_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
  weekday: 'long',
};
const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
const DATE_AND_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  ...TIME_FORMAT,
  day: 'numeric',
  month: 'short',
};

/**
 * Lists every given day with the events overlapping it in the regional time zone. An event
 * ending exactly at midnight does not reach the day that starts there.
 */
export const groupEventsByDay = ({
  days,
  events,
  locale,
  timeZone,
}: GroupEventsByDayParams): readonly EventDay[] => {
  const headingFormatter = new Intl.DateTimeFormat(locale, DAY_HEADING_FORMAT);
  const timedEvents = events.map((event) => ({
    endTime: Date.parse(event.endsAt),
    event,
    startTime: Date.parse(event.startsAt),
  }));

  return days.map((date) => {
    const dayStart = startOfZonedDay({ date, timeZone }).getTime();
    const nextDayStart = startOfZonedDay({
      date: addDays({ date, days: 1 }),
      timeZone,
    }).getTime();

    return {
      date,
      events: timedEvents
        .filter(({ endTime, startTime }) => startTime < nextDayStart && endTime > dayStart)
        .map(({ event }) => event),
      label: headingFormatter.format(toUtcMidnight(date)),
    };
  });
};

/** An event's local time range, with dates once it reaches another day. */
export const formatEventTime = ({
  endsAt,
  locale,
  startsAt,
  timeZone,
}: FormatEventTimeParams): string => {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const isWithinOneDay =
    readZonedDateTime({ instant: start, timeZone }).date ===
    readZonedDateTime({ instant: end, timeZone }).date;
  const format = isWithinOneDay ? TIME_FORMAT : DATE_AND_TIME_FORMAT;

  return new Intl.DateTimeFormat(locale, { ...format, timeZone }).formatRange(start, end);
};
