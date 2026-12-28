import { ApiFailureKind } from '../../../common/api/types';
import type { ApiFailure } from '../../../common/api/types';
import { SaveViewFailureKind } from '../types';
import type { SaveViewFailure } from '../types';

// The backend answers a duplicate type + title pair with 409 Conflict.
const HTTP_CONFLICT = 409;
// An update of an unknown view is answered with 404 Not Found.
const HTTP_NOT_FOUND = 404;
const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response.';
const AUTHORIZATION_MESSAGE = 'Your session ended. Log in again to save the view.';

// The statuses the view form explains itself; any other keeps the server's message.
const HTTP_STATUS_TO_SAVE_VIEW_FAILURE: Readonly<Record<number, SaveViewFailure>> = {
  [HTTP_CONFLICT]: { kind: SaveViewFailureKind.DuplicateTitle },
  [HTTP_NOT_FOUND]: { kind: SaveViewFailureKind.Missing },
};

// Translates generic API failures into the cases the view form handles.
const API_FAILURE_TO_SAVE_VIEW_FAILURE: Readonly<
  Record<ApiFailureKind, (failure: ApiFailure) => SaveViewFailure>
> = {
  // Keeps the issues so each one lands on its field.
  [ApiFailureKind.Validation]: (failure) => ({
    issues: 'issues' in failure ? failure.issues : {},
    kind: SaveViewFailureKind.Invalid,
  }),
  // Retrying cannot help until the user signs in again.
  [ApiFailureKind.Unauthorized]: () => ({
    kind: SaveViewFailureKind.Unknown,
    message: AUTHORIZATION_MESSAGE,
  }),
  // Separates the refusals the form can explain from the rest.
  [ApiFailureKind.Http]: (failure) =>
    ('status' in failure ? HTTP_STATUS_TO_SAVE_VIEW_FAILURE[failure.status] : undefined) ?? {
      kind: SaveViewFailureKind.Unknown,
      message: 'message' in failure ? failure.message : UNEXPECTED_RESPONSE_MESSAGE,
    },
  // Worth a retry once the connection is back.
  [ApiFailureKind.Network]: () => ({ kind: SaveViewFailureKind.Network }),
  // The save may have worked, but its answer cannot be trusted.
  [ApiFailureKind.Decode]: () => ({
    kind: SaveViewFailureKind.Unknown,
    message: UNEXPECTED_RESPONSE_MESSAGE,
  }),
};

// Maps one API failure of `POST /views` or `PUT /views/:id` to its save failure.
export const toSaveViewFailure = (failure: ApiFailure): SaveViewFailure =>
  API_FAILURE_TO_SAVE_VIEW_FAILURE[failure.kind](failure);
