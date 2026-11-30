import type { TextTone } from 'myralios-ui';
import type { LoadState } from '../../../../common/load-state/types';
import type { ExpenseSummary } from '../../types';

export interface ExpenseTotalsProps {
  readonly onRetry: () => void;
  readonly state: LoadState;
  readonly summary: ExpenseSummary;
}

export interface ExpenseTotalProps {
  readonly label: string;
  readonly tone: TextTone;
  readonly value: string;
}
