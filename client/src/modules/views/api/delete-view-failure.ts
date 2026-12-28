import { ApiFailureKind } from '../../../common/api/types';
import type { ApiFailure } from '../../../common/api/types';
import { DeleteViewFailureKind } from '../types';
import type { DeleteViewFailure } from '../types';

const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response.';
const AUTHORIZATION_MESSAGE = 'Your session ended. Log in again to delete the view.';
const NETWORK_MESSAGE = 'Unable to reach the server. Check your connection.';
const INVALID_MESSAGE = 'Could not delete the view.';

// Translates generic API failures into the cases the delete confirmation handles.
const API_FAILURE_TO_DELETE_VIEW_FAILURE: Readonly<
  Record<ApiFailureKind, (failure: ApiFailure) => DeleteViewFailure>
> = {
  [ApiFailureKind.Validation]: (failure) => ({
    issues: 'issues' in failure ? failure.issues : {},
    kind: DeleteViewFailureKind.Invalid,
  }),
  [ApiFailureKind.Unauthorized]: () => ({
    kind: DeleteViewFailureKind.Unknown,
    message: AUTHORIZATION_MESSAGE,
  }),
  [ApiFailureKind.Http]: (failure) => ({
    kind: DeleteViewFailureKind.Unknown,
    message: 'message' in failure ? failure.message : UNEXPECTED_RESPONSE_MESSAGE,
  }),
  [ApiFailureKind.Network]: () => ({ kind: DeleteViewFailureKind.Network }),
  [ApiFailureKind.Decode]: () => ({
    kind: DeleteViewFailureKind.Unknown,
    message: UNEXPECTED_RESPONSE_MESSAGE,
  }),
};

// Maps one API failure of `DELETE /views` to its delete failure.
export const toDeleteViewFailure = (failure: ApiFailure): DeleteViewFailure =>
  API_FAILURE_TO_DELETE_VIEW_FAILURE[failure.kind](failure);

// The wording shown inside the confirmation, per failure.
const DELETE_VIEW_FAILURE_TO_MESSAGE: Readonly<
  Record<DeleteViewFailureKind, (failure: DeleteViewFailure) => string>
> = {
  [DeleteViewFailureKind.Invalid]: () => INVALID_MESSAGE,
  [DeleteViewFailureKind.Network]: () => NETWORK_MESSAGE,
  [DeleteViewFailureKind.Unknown]: (failure) =>
    'message' in failure ? failure.message : UNEXPECTED_RESPONSE_MESSAGE,
};

// Says why a delete failed, so the user knows whether retrying can help.
export const describeDeleteViewFailure = (failure: DeleteViewFailure): string =>
  DELETE_VIEW_FAILURE_TO_MESSAGE[failure.kind](failure);
