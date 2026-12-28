import type { View } from '../../types';

export interface EditViewFormProps {
  readonly onCancel: () => void;
  readonly onSaved: (view: View) => void;
  // Prefills the form on mount, so callers key the form by view id.
  readonly view: View;
}
