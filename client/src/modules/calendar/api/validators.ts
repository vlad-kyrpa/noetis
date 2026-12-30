import type { HttpValidationIssues } from '../../../common/api/types';
import { EventFrequency } from '../types';
import type { EventRepeat, ValidateEventParams } from '../types';

const MILLISECONDS_PER_DAY = 86_400_000;
const UNREADABLE_INSTANT = '';

// The longest block of a series: longer ones would overlap the next occurrence.
const FREQUENCY_TO_LONGEST_DAYS: Readonly<Record<EventFrequency, number>> = {
  [EventFrequency.Daily]: 1,
  [EventFrequency.Weekly]: 7,
  [EventFrequency.Monthly]: 28,
  [EventFrequency.Yearly]: 365,
};

const FREQUENCY_TO_TOO_LONG_ISSUE: Readonly<Record<EventFrequency, string>> = {
  [EventFrequency.Daily]: 'A daily event can last at most 1 day.',
  [EventFrequency.Weekly]: 'A weekly event can last at most 7 days.',
  [EventFrequency.Monthly]: 'A monthly event can last at most 28 days.',
  [EventFrequency.Yearly]: 'A yearly event can last at most 365 days.',
};

interface FindRepeatIssuesParams {
  readonly earliestRepeatStart: Date;
  readonly endsAt: string;
  readonly repeat: EventRepeat;
  readonly startsAt: string;
}

// The rules only a series has, for a block whose start and end are already in order.
const findRepeatIssues = ({
  earliestRepeatStart,
  endsAt,
  repeat,
  startsAt,
}: FindRepeatIssuesParams): HttpValidationIssues => {
  const { frequency, until } = repeat;
  const startTime = Date.parse(startsAt);
  const longestBlock = FREQUENCY_TO_LONGEST_DAYS[frequency] * MILLISECONDS_PER_DAY;
  const isTooLong = Date.parse(endsAt) - startTime > longestBlock;
  const isTooOld = startTime < earliestRepeatStart.getTime();
  const isEndedBeforeStart =
    until !== null && (until === UNREADABLE_INSTANT || Date.parse(until) <= startTime);

  return {
    ...(isTooLong && { endsAt: FREQUENCY_TO_TOO_LONG_ISSUE[frequency] }),
    ...(isTooOld && { startsAt: 'A repeating event can start at most 10 years ago.' }),
    ...(isEndedBeforeStart && { until: 'The last day cannot be before the start day.' }),
  };
};

// The rules every event has about its time block.
const findTimeIssues = ({
  endsAt,
  startsAt,
}: ValidateEventParams['input']): HttpValidationIssues => {
  const isStartMissing = startsAt === UNREADABLE_INSTANT;
  const isEndMissing = endsAt === UNREADABLE_INSTANT;

  if (isStartMissing || isEndMissing) {
    return {
      ...(isStartMissing && { startsAt: 'Enter a start date and time.' }),
      ...(isEndMissing && { endsAt: 'Enter an end date and time.' }),
    };
  }

  return Date.parse(endsAt) > Date.parse(startsAt)
    ? {}
    : { endsAt: 'The event must end after it starts.' };
};

/** Mirrors the backend's rules so a refused event is explained on its field and never sent. */
export const validateEventInput = ({
  earliestRepeatStart,
  input,
}: ValidateEventParams): HttpValidationIssues => {
  const timeIssues = findTimeIssues(input);
  const repeat = 'repeat' in input ? input.repeat : null;
  const hasValidTimes = Object.keys(timeIssues).length === 0;
  const repeatIssues =
    repeat !== null && hasValidTimes
      ? findRepeatIssues({
          earliestRepeatStart,
          endsAt: input.endsAt,
          repeat,
          startsAt: input.startsAt,
        })
      : {};

  return {
    ...(input.title.trim() === '' && { title: 'Enter an event title.' }),
    ...timeIssues,
    ...repeatIssues,
  };
};
