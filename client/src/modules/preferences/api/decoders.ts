import { isRecord } from '../../../common/api/decoders';
import type { Decoder } from '../../../common/api/types';
import type { UserPreferences } from '../types';

// Accepts only an answer that names a time zone.
export const decodeUserPreferences: Decoder<UserPreferences> = (value) =>
  isRecord(value) && typeof value.timeZone === 'string' ? { timeZone: value.timeZone } : undefined;
