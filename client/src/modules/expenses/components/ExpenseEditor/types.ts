import type { ExpenseRecord } from '../../types';

export interface ExpenseEditorProps {
  // Where the back link goes: the list the record was opened from.
  readonly backTo: string;
  readonly expense: ExpenseRecord;
  readonly onSaved: (expense: ExpenseRecord) => void;
}
