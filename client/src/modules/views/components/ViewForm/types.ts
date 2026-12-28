import type { ViewFormModel } from '../../types';

export interface ViewFormProps {
  readonly form: ViewFormModel;
  readonly onCancel: () => void;
  readonly submitLabel: string;
  // Shown on the disabled button while saving.
  readonly submittingLabel: string;
}
