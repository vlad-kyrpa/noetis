import type { NextPageState } from '../../load-state/types';

export interface LoadMoreButtonProps {
  readonly hasMore: boolean;
  readonly nextPageState: NextPageState;
  readonly onLoadMore: () => void;
}
