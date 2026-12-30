import { ApiFailureKind } from '../../../common/api/types';
import type { ApiFailure } from '../../../common/api/types';
import type { EventFormFeedback } from '../types';

export const NO_EVENT_FORM_FEEDBACK: EventFormFeedback = { issues: {}, message: null };

const HTTP_BAD_REQUEST = 400;
const GENERIC_HTTP_MESSAGE = 'Could not save the change. Please try again.';

const HTTP_STATUS_TO_MESSAGE: Readonly<Partial<Record<number, string>>> = {
  404: 'This event no longer exists.',
  409: 'This event changed somewhere else. Reload the page and try again.',
};

const API_FAILURE_TO_MESSAGE: Readonly<
  Record<Exclude<ApiFailureKind, ApiFailureKind.Http>, string | null>
> = {
  [ApiFailureKind.Validation]: null,
  [ApiFailureKind.Unauthorized]: 'Your session ended. Log in again to save the event.',
  [ApiFailureKind.Network]: 'Unable to reach the server. Check your connection.',
  [ApiFailureKind.Decode]: 'The server sent an unexpected response.',
};

// A refused request says which rule it broke; other statuses have their own wording.
const resolveFailureMessage = (failure: ApiFailure): string | null => {
  if (failure.kind !== ApiFailureKind.Http) {
    return API_FAILURE_TO_MESSAGE[failure.kind];
  }

  return failure.status === HTTP_BAD_REQUEST
    ? failure.message
    : (HTTP_STATUS_TO_MESSAGE[failure.status] ?? GENERIC_HTTP_MESSAGE);
};

/** Places a failed save or delete on its fields (validation) or as one form message. */
export const toEventFormFeedback = (failure: ApiFailure): EventFormFeedback => ({
  issues: failure.kind === ApiFailureKind.Validation ? failure.issues : {},
  message: resolveFailureMessage(failure),
});
