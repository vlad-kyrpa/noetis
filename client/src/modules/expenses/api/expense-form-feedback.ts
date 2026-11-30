import { ApiFailureKind } from '../../../common/api/types';
import type { ApiFailure } from '../../../common/api/types';
import type { ExpenseFormFeedback } from '../types';

export const NO_EXPENSE_FORM_FEEDBACK: ExpenseFormFeedback = { issues: {}, message: null };

// Form-level wording per failure; validation issues are shown on their fields instead.
const API_FAILURE_TO_EXPENSE_FORM_MESSAGE: Readonly<Record<ApiFailureKind, string | null>> = {
  [ApiFailureKind.Validation]: null,
  [ApiFailureKind.Unauthorized]: 'Your session ended. Log in again to save the record.',
  [ApiFailureKind.Http]: 'Could not save the record. Please try again.',
  [ApiFailureKind.Network]: 'Unable to reach the server. Check your connection.',
  [ApiFailureKind.Decode]: 'The server sent an unexpected response.',
};

/** Places a failed write on its fields (validation) or as one form message (everything else). */
export const toExpenseFormFeedback = (failure: ApiFailure): ExpenseFormFeedback => ({
  issues: failure.kind === ApiFailureKind.Validation ? failure.issues : {},
  message: API_FAILURE_TO_EXPENSE_FORM_MESSAGE[failure.kind],
});
