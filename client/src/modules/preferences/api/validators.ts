import type { HttpValidationIssues } from '../../../common/api/types';
import { UNKNOWN_TIME_ZONE_MESSAGE } from '../time-zone-form-state';
import { isKnownTimeZone } from '../time-zones';
import type { UserPreferences } from '../types';

// Mirrors the backend rule so an unknown zone is never sent.
export const validateUserPreferences = ({ timeZone }: UserPreferences): HttpValidationIssues =>
  isKnownTimeZone(timeZone) ? {} : { timeZone: UNKNOWN_TIME_ZONE_MESSAGE };
