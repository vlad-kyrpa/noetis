import type { View } from '../../types';

export interface EditViewFormProps {
  readonly onCancel: () => void;
  readonly onSaved: (view: View) => void;
  readonly view: View;
}
