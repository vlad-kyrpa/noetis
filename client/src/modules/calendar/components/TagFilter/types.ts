import type { LoadState } from '../../../../common/load-state/types';

/** The tag toggles and the state of their load. */
export interface TagFilterProps {
  readonly onRetry: () => void;
  readonly onToggle: (label: string) => void;
  readonly options: readonly string[];
  readonly selected: readonly string[];
  readonly state: LoadState;
}
