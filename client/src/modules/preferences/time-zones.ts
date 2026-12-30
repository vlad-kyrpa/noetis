import type { ListTimeZoneOptionsParams } from './types';

const ZONE_NAME_PATTERN = /^[A-Za-z]/;

// Tells whether this browser can format dates in the zone; formatting an unknown one throws.
// Offsets such as `+02:00` are refused, as the backend does.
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
