import type { LoadState } from '../../../../common/load-state/types';

export interface BalanceTotalProps {
  // Minor units: every gained amount minus every spent one.
  readonly balance: number;
  readonly state: LoadState;
}

export interface ResolveBalanceLabelParams {
  // The formatted balance, used once it is loaded.
  readonly label: string;
  readonly state: LoadState;
}
