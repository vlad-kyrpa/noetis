import type { NextPageState } from '../../load-state/types';

export interface LoadMoreButtonProps {
  // Nothing renders when the list is complete.
  readonly hasMore: boolean;
  readonly nextPageState: NextPageState;
  readonly onLoadMore: () => void;
}
