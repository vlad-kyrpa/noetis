import { parseIsoDate } from '../../../common/regional/iso-date';
import type { IsoDate } from '../../../common/regional/types';
import { readZonedDateTime } from '../../../common/regional/zoned-time';
import { parseTagsText } from '../../../common/tags/tags-text';
import { routes } from '../../../routes';
import { CalendarPeriodKind } from '../types';
import type {
  CalendarPathParams,
  CalendarSelection,
  CreateNewEventDraftParams,
  EventId,
  NewEventDefaultsParams,
  ReadCalendarSelectionParams,
  SavedEventPathParams,
} from '../types';
import { CALENDAR_PERIOD_DEFINITIONS, listPeriodDays } from './calendar-periods';

export const DATE_PARAM = 'date';
export const TAGS_PARAM = 'tags';
const TAGS_PARAM_SEPARATOR = ',';
// Only needed to split a relative URL; it never leaves this module.
const PARSING_ORIGIN = 'http://calendar.invalid';

export const CALENDAR_PERIOD_ROUTES: Readonly<Record<CalendarPeriodKind, string>> = {
  [CalendarPeriodKind.Week]: routes.calendar.week,
  [CalendarPeriodKind.Month]: routes.calendar.month,
};

interface CalendarLocation {
  readonly dateParam: string | null;
  readonly kind: CalendarPeriodKind;
  readonly tagsParam: string | null;
}

// Reads a same-app URL as a calendar list, or `null` when it is another page.
const readCalendarLocation = (path: string | null): CalendarLocation | null => {
  if (path === null) {
    return null;
  }

  const { pathname, searchParams } = new URL(path, PARSING_ORIGIN);
  const kind = Object.values(CalendarPeriodKind).find(
    (candidate) => CALENDAR_PERIOD_ROUTES[candidate] === pathname,
  );

  return kind === undefined
    ? null
    : {
        dateParam: searchParams.get(DATE_PARAM),
        kind,
        tagsParam: searchParams.get(TAGS_PARAM),
      };
};

/** Maps the URL to what the calendar shows; a missing or invalid date means regional today. */
export const readCalendarSelection = ({
  dateParam,
  firstDayOfWeek,
  kind,
  tagsParam,
  today,
}: ReadCalendarSelectionParams): CalendarSelection => {
  const date = (dateParam === null ? undefined : parseIsoDate(dateParam)) ?? today;
  const anchor = CALENDAR_PERIOD_DEFINITIONS[kind].snap({ date, firstDayOfWeek });

  return { date, period: { anchor, kind }, tags: parseTagsText(tagsParam ?? '') };
};

/** The URL of one calendar list. */
export const createCalendarPath = ({ date, kind, tags }: CalendarPathParams): string => {
  const searchParams = new URLSearchParams({ [DATE_PARAM]: date });

  if (tags.length > 0) {
    searchParams.set(TAGS_PARAM, tags.join(TAGS_PARAM_SEPARATOR));
  }

  return `${CALENDAR_PERIOD_ROUTES[kind]}?${searchParams.toString()}`;
};

/** The details page of one event. */
export const createEventDetailsPath = (eventId: EventId): string =>
  routes.calendar.details.replace(':eventId', encodeURIComponent(eventId));

/** Where a save leads: the list it came from, moved to the local day the event now starts. */
export const createSavedEventPath = ({
  returnTo,
  startsAt,
  timeZone,
}: SavedEventPathParams): string => {
  const origin = readCalendarLocation(returnTo);
  const { date } = readZonedDateTime({ instant: new Date(startsAt), timeZone });

  return createCalendarPath({
    date,
    kind: origin?.kind ?? CalendarPeriodKind.Week,
    tags: parseTagsText(origin?.tagsParam ?? ''),
  });
};

/**
 * What + prefills from the list it was pressed on: its tags, and today, or the list's first day
 * when today is not listed.
 */
export const resolveNewEventDefaults = ({
  firstDayOfWeek,
  returnTo,
  today,
}: NewEventDefaultsParams): CreateNewEventDraftParams => {
  const origin = readCalendarLocation(returnTo);

  if (origin === null) {
    return { date: today, tags: [] };
  }

  const { period, tags } = readCalendarSelection({ ...origin, firstDayOfWeek, today });
  const listedDays: readonly IsoDate[] = listPeriodDays(period);

  return { date: listedDays.includes(today) ? today : period.anchor, tags };
};
