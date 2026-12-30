import { z } from 'zod';
import { failure, success, type Result } from '../../common/utils/result';
import type { UserPreferences } from '../types';

const FALLBACK_TIME_ZONE = 'UTC';
// Zone names start with a letter; newer runtimes also accept offsets such as `+02:00`, which
// older browsers cannot format.
const ZONE_NAME_PATTERN = /^[A-Za-z]/;
const INVALID_STORED_PREFERENCES_MESSAGE = 'Stored preferences are invalid';

/** Tells whether the runtime can place an instant in the named time zone. */
export const isKnownTimeZone = (timeZone: string): boolean => {
  if (!ZONE_NAME_PATTERN.test(timeZone)) {
    return false;
  }

  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
};

/** Guards the stored document and the write endpoint with the same rules. */
export const userPreferencesSchema: z.ZodType<UserPreferences> = z.object({
  timeZone: z.string().refine(isKnownTimeZone),
});

/** Picks the zone of new preferences; a first fetch must never fail because of the browser. */
export const resolveInitialTimeZone = (browserTimeZone: string | undefined): string =>
  browserTimeZone !== undefined && isKnownTimeZone(browserTimeZone)
    ? browserTimeZone
    : FALLBACK_TIME_ZONE;

/** Turns preferences into the stored document, refusing to persist an invalid one. */
export const serializePreferences = (preferences: UserPreferences): string =>
  JSON.stringify(userPreferencesSchema.parse(preferences));

/** Reads text that may not be JSON at all, leaving the rejection to the schema. */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Validates a stored document, so a damaged row is reported instead of silently replaced. */
export const parseStoredPreferences = (settings: string): Result<UserPreferences> => {
  const parsed = userPreferencesSchema.safeParse(parseJson(settings));

  return parsed.success ? success(parsed.data) : failure(INVALID_STORED_PREFERENCES_MESSAGE);
};
