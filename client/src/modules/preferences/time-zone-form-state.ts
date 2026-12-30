import { ApiFailureKind } from '../../common/api/types';
import type { ApiFailure } from '../../common/api/types';
import { TimeZoneFormState } from './types';
import type { CanSaveTimeZoneParams } from './types';

export const UNKNOWN_TIME_ZONE_MESSAGE = 'Choose a known time zone.';
const AUTHORIZATION_MESSAGE = 'Your session ended. Log in again to save the time zone.';
const NETWORK_MESSAGE = 'Unable to reach the server. Check your connection.';
const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response.';

const API_FAILURE_TO_TIME_ZONE_MESSAGE: Readonly<
  Record<ApiFailureKind, (failure: ApiFailure) => string>
> = {
  [ApiFailureKind.Validation]: () => UNKNOWN_TIME_ZONE_MESSAGE,
  [ApiFailureKind.Unauthorized]: () => AUTHORIZATION_MESSAGE,
  [ApiFailureKind.Http]: (failure) =>
    'message' in failure ? failure.message : UNEXPECTED_RESPONSE_MESSAGE,
  [ApiFailureKind.Network]: () => NETWORK_MESSAGE,
  [ApiFailureKind.Decode]: () => UNEXPECTED_RESPONSE_MESSAGE,
};

// Turns a failed save into what the form shows.
export const toTimeZoneFailureMessage = (failure: ApiFailure): string =>
  API_FAILURE_TO_TIME_ZONE_MESSAGE[failure.kind](failure);

// Saving is worth offering for a new zone, or to replace preferences that could not be loaded.
export const canSaveTimeZone = ({
  currentTimeZone,
  hasLoadFailed,
  selectedTimeZone,
  state,
}: CanSaveTimeZoneParams): boolean => {
  const isChanged = selectedTimeZone !== currentTimeZone;

  return state === TimeZoneFormState.Ready && (isChanged || hasLoadFailed);
};
