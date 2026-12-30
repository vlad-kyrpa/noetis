import type { ListTimeZoneOptionsParams } from './types';

// Zone names start with a letter; newer engines also accept offsets such as `+02:00`, which
// the backend refuses.
const ZONE_NAME_PATTERN = /^[A-Za-z]/;

// Tells whether this browser can format dates in the zone; formatting an unknown one throws.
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

// Keeps the current zone selectable even when the browser does not list it, e.g. `UTC`.
export const listTimeZoneOptions = ({
  currentTimeZone,
  supportedTimeZones,
}: ListTimeZoneOptionsParams): readonly string[] =>
  [...new Set([...supportedTimeZones, currentTimeZone])].sort();
