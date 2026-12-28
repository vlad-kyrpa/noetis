import type { ViewFormModel } from '../../types';

export interface ViewFormProps {
  readonly form: ViewFormModel;
  readonly onCancel: () => void;
  readonly submitLabel: string;
  readonly submittingLabel: string;
}
