import type { HttpValidationIssues } from '../../../common/api/types';
import { SaveViewFailureKind } from '../types';
import type { SaveViewFailure, ViewFormFeedback } from '../types';

const NO_ISSUES: HttpValidationIssues = {};
const DUPLICATE_TITLE_MESSAGE = 'A view with this title already exists.';
const MISSING_VIEW_MESSAGE = 'This view no longer exists.';
const NETWORK_MESSAGE = 'Unable to reach the server. Check your connection.';

export const NO_VIEW_FORM_FEEDBACK: ViewFormFeedback = { issues: NO_ISSUES, message: null };

// Decides where each failure is shown: on the title, per field, or as a form-level message.
const SAVE_VIEW_FAILURE_TO_FEEDBACK: Readonly<
  Record<SaveViewFailureKind, (failure: SaveViewFailure) => ViewFormFeedback>
> = {
  // The title is what the user has to change.
  [SaveViewFailureKind.DuplicateTitle]: () => ({
    issues: { title: DUPLICATE_TITLE_MESSAGE },
    message: null,
  }),
  // Each issue already names its field.
  [SaveViewFailureKind.Invalid]: (failure) => ({
    issues: 'issues' in failure ? failure.issues : NO_ISSUES,
    message: null,
  }),
  // No field can fix a view that is gone.
  [SaveViewFailureKind.Missing]: () => ({ issues: NO_ISSUES, message: MISSING_VIEW_MESSAGE }),
  // Points at the connection rather than the input.
  [SaveViewFailureKind.Network]: () => ({ issues: NO_ISSUES, message: NETWORK_MESSAGE }),
  // Passes on the reason, when there is one.
  [SaveViewFailureKind.Unknown]: (failure) => ({
    issues: NO_ISSUES,
    message: 'message' in failure ? failure.message : null,
  }),
};

// Turns a failed save into what the view form shows.
export const toViewFormFeedback = (failure: SaveViewFailure): ViewFormFeedback =>
  SAVE_VIEW_FAILURE_TO_FEEDBACK[failure.kind](failure);
