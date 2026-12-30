import { EventFrequency } from '../types';

export const MILLISECONDS_PER_DAY = 86_400_000;

/** The shortest gap between two repeats, which also bounds how long a repeating block may be. */
export const EVENT_FREQUENCY_TO_SHORTEST_PERIOD_MS: Record<EventFrequency, number> = {
  [EventFrequency.Daily]: MILLISECONDS_PER_DAY,
  [EventFrequency.Weekly]: 7 * MILLISECONDS_PER_DAY,
  [EventFrequency.Monthly]: 28 * MILLISECONDS_PER_DAY,
  [EventFrequency.Yearly]: 365 * MILLISECONDS_PER_DAY,
};
