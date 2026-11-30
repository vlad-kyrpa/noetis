import type { LoadState } from '../../../../common/load-state/types';
import type { NoteSummary } from '../../types';

export interface NoteListProps {
  // Shown when nothing matches: an empty view and an empty search read differently.
  readonly emptyMessage: string;
  readonly notes: readonly NoteSummary[];
  readonly onRetry: () => void;
  readonly state: LoadState;
}

export interface NoteRowProps {
  readonly note: NoteSummary;
}
