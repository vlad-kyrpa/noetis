import type { NoteFormModel } from '../../types';

// Button wording of one form kind (create or edit), idle and while the request runs.
export interface NoteFormLabels {
  readonly submit: string;
  readonly submitting: string;
}

export interface NoteFormProps {
  readonly form: NoteFormModel;
  // Edit disables submit until something changed; create always allows it.
  readonly isSubmitAllowed: boolean;
  readonly labels: NoteFormLabels;
  // Shows a Cancel button; `null` hides it (the edit page leaves via its back link).
  readonly onCancel: (() => void) | null;
}
