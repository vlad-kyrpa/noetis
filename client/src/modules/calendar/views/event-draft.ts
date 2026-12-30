import { addDays, parseIsoDate, subtractYears } from '../../../common/regional/iso-date';
import {
  readZonedDateTime,
  resolveZonedInstant,
  startOfZonedDay,
} from '../../../common/regional/zoned-time';
import { formatTagsText, parseTagsText } from '../../../common/tags/tags-text';
import { EventScope } from '../types';
import type {
  CalendarEvent,
  CreateEventDraftParams,
  CreateNewEventDraftParams,
  EventDraft,
  EventDraftComparisonParams,
  EventInput,
  EventRepeat,
  EventUpdate,
  ResolveEarliestRepeatStartParams,
  ToEventInputParams,
  ToEventUpdateParams,
} from '../types';

const EMPTY_FIELD = '';
const DEFAULT_START_TIME = '09:00';
const DEFAULT_END_TIME = '10:00';
const EARLIEST_REPEAT_YEARS_AGO = 10;
const MILLISECOND = 1;

/** A date and time field pair with the instant it was saved as. */
interface DraftInstantParams {
  readonly date: string;
  readonly savedInstant: string | undefined;
  readonly time: string;
  readonly timeZone: string;
}

/** The exclusive end of a series and the zone to show it in. */
interface LastDayParams {
  readonly timeZone: string;
  readonly until: string | null;
}

// The last local day a series covers, as the form shows its exclusive end.
const readLastDay = ({ timeZone, until }: LastDayParams): string =>
  until === null
    ? EMPTY_FIELD
    : readZonedDateTime({ instant: new Date(Date.parse(until) - MILLISECOND), timeZone }).date;

/** Seeds the form from a saved event, in the regional time zone. */
export const createEventDraft = ({ event, timeZone }: CreateEventDraftParams): EventDraft => {
  const start = readZonedDateTime({ instant: new Date(event.startsAt), timeZone });
  const end = readZonedDateTime({ instant: new Date(event.endsAt), timeZone });

  return {
    description: event.description ?? EMPTY_FIELD,
    endDate: end.date,
    endTime: end.time,
    frequency: event.repeat?.frequency ?? null,
    lastDay: readLastDay({ timeZone, until: event.repeat?.until ?? null }),
    startDate: start.date,
    startTime: start.time,
    tagsText: formatTagsText(event.tags),
    title: event.title,
  };
};

/** The form of a new one-time event on a chosen day. */
export const createNewEventDraft = ({ date, tags }: CreateNewEventDraftParams): EventDraft => ({
  description: EMPTY_FIELD,
  endDate: date,
  endTime: DEFAULT_END_TIME,
  frequency: null,
  lastDay: EMPTY_FIELD,
  startDate: date,
  startTime: DEFAULT_START_TIME,
  tagsText: formatTagsText(tags),
  title: EMPTY_FIELD,
});

// The instant of a date and time field pair, blank when incomplete. Unchanged fields keep the
// saved instant, which a repeated local time could not be converted back to.
const toDraftInstant = ({ date, savedInstant, time, timeZone }: DraftInstantParams): string => {
  if (savedInstant !== undefined) {
    const saved = readZonedDateTime({ instant: new Date(savedInstant), timeZone });

    if (saved.date === date && saved.time === time) {
      return savedInstant;
    }
  }

  const day = parseIsoDate(date);
  const instant =
    day === undefined ? undefined : resolveZonedInstant({ date: day, time, timeZone });

  return instant?.toISOString() ?? EMPTY_FIELD;
};

// The exclusive end after the last day: blank text is endless, unreadable text stays invalid.
const toRepeatUntil = ({ draft, savedEvent, timeZone }: ToEventInputParams): string | null => {
  if (draft.lastDay === EMPTY_FIELD) {
    return null;
  }

  const savedUntil = savedEvent?.repeat?.until ?? null;

  if (savedUntil !== null && readLastDay({ timeZone, until: savedUntil }) === draft.lastDay) {
    return savedUntil;
  }

  const lastDay = parseIsoDate(draft.lastDay);

  return lastDay === undefined
    ? EMPTY_FIELD
    : startOfZonedDay({ date: addDays({ date: lastDay, days: 1 }), timeZone }).toISOString();
};

// The repeat rule the form describes, if any.
const toEventRepeat = (inputParams: ToEventInputParams): EventRepeat | null => {
  const { frequency } = inputParams.draft;

  return frequency === null ? null : { frequency, until: toRepeatUntil(inputParams) };
};

/** Turns the form into what is saved: trimmed text, unique tags and UTC instants. */
export const toEventInput = (inputParams: ToEventInputParams): EventInput => {
  const { draft, savedEvent, timeZone } = inputParams;
  const description = draft.description.trim();

  return {
    description: description === EMPTY_FIELD ? null : description,
    endsAt: toDraftInstant({
      date: draft.endDate,
      savedInstant: savedEvent?.endsAt,
      time: draft.endTime,
      timeZone,
    }),
    repeat: toEventRepeat(inputParams),
    startsAt: toDraftInstant({
      date: draft.startDate,
      savedInstant: savedEvent?.startsAt,
      time: draft.startTime,
      timeZone,
    }),
    tags: parseTagsText(draft.tagsText),
    title: draft.title.trim(),
  };
};

/** Shapes a save for its scope; one day of a series carries no repeat rule. */
export const toEventUpdate = ({ input, scope }: ToEventUpdateParams): EventUpdate => {
  const { repeat, ...details } = input;

  return scope === EventScope.One
    ? { event: details, scope }
    : { event: { ...details, repeat }, scope };
};

// What tells two repeat rules of the form apart; a last day means nothing without a frequency.
const toRepeatRuleKey = ({ frequency, lastDay }: EventDraft): string =>
  frequency === null ? EMPTY_FIELD : `${frequency} ${lastDay}`;

// Everything saving would change, in one comparable form. Tags are a set.
const toSavedFieldsKey = (draft: EventDraft): string =>
  JSON.stringify([
    draft.title.trim(),
    draft.description.trim(),
    [...parseTagsText(draft.tagsText)].sort(),
    draft.startDate,
    draft.startTime,
    draft.endDate,
    draft.endTime,
    toRepeatRuleKey(draft),
  ]);

/** Tells whether saving would change the event. */
export const hasEventDraftChanges = ({
  draft,
  event,
  timeZone,
}: EventDraftComparisonParams): boolean =>
  toSavedFieldsKey(draft) !== toSavedFieldsKey(createEventDraft({ event, timeZone }));

/**
 * The scopes a save may use. A one-time event has a single, implied one; a changed repeat rule
 * cannot apply to one day only.
 */
export const listSaveScopes = ({
  draft,
  event,
  timeZone,
}: EventDraftComparisonParams): readonly EventScope[] => {
  const savedDraft = createEventDraft({ event, timeZone });
  const hasRepeatRuleChanged = toRepeatRuleKey(draft) !== toRepeatRuleKey(savedDraft);

  if (hasRepeatRuleChanged) {
    return [EventScope.ThisAndLater];
  }

  return event.repeat === null ? [EventScope.One] : [EventScope.One, EventScope.ThisAndLater];
};

/** A series can lose one day or everything from it on; a one-time event is just deleted. */
export const listDeleteScopes = ({ repeat }: CalendarEvent): readonly EventScope[] =>
  repeat === null ? [EventScope.One] : [EventScope.One, EventScope.ThisAndLater];

/** The first instant a new series may start, as the backend limits how far back it reaches. */
export const resolveEarliestRepeatStart = ({
  timeZone,
  today,
}: ResolveEarliestRepeatStartParams): Date =>
  startOfZonedDay({
    date: subtractYears({ date: today, years: EARLIEST_REPEAT_YEARS_AGO }),
    timeZone,
  });
