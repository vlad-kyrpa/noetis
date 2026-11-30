import { ApiFailureKind } from '../../../common/api/types';
import type { ApiFailure } from '../../../common/api/types';
import type { NoteFormFeedback } from '../types';

export const NO_NOTE_FORM_FEEDBACK: NoteFormFeedback = { issues: {}, message: null };

// Form-level wording per failure; validation issues are shown on their fields instead.
const API_FAILURE_TO_NOTE_FORM_MESSAGE: Readonly<Record<ApiFailureKind, string | null>> = {
  [ApiFailureKind.Validation]: null,
  [ApiFailureKind.Unauthorized]: 'Your session ended. Log in again to save the note.',
  [ApiFailureKind.Http]: 'Could not save the note. Please try again.',
  [ApiFailureKind.Network]: 'Unable to reach the server. Check your connection.',
  [ApiFailureKind.Decode]: 'The server sent an unexpected response.',
};

/**
 * Places a failed note write on its fields (validation) or as one form message (everything
 * else). Shared by the create and edit forms so both read the same.
 */
export const toNoteFormFeedback = (failure: ApiFailure): NoteFormFeedback => ({
  issues: failure.kind === ApiFailureKind.Validation ? failure.issues : {},
  message: API_FAILURE_TO_NOTE_FORM_MESSAGE[failure.kind],
});
