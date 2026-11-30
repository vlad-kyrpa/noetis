import type { LoadState } from '../../../../common/load-state/types';
import type { ExpenseRecord } from '../../types';

export interface ExpenseListProps {
  // Shown when nothing matches: an empty period and an empty search read differently.
  readonly emptyMessage: string;
  readonly expenses: readonly ExpenseRecord[];
  readonly onRetry: () => void;
  readonly state: LoadState;
}

export interface ExpenseRowProps {
  readonly expense: ExpenseRecord;
}
