import type { LoadState } from '../../../../common/load-state/types';
import type { BuiltInViewLink, View, ViewId } from '../../types';

export interface ViewsListProps {
  // Listed first, in this order, without tags.
  readonly builtInViews: readonly BuiltInViewLink[];
  // Builds the area's route of one view, e.g. `/tasks/views/:viewId`.
  readonly createViewPath: (viewId: ViewId) => string;
  readonly customViews: readonly View[];
  readonly customViewsState: LoadState;
  // Accessible name of the list, e.g. "Task views".
  readonly label: string;
  readonly onRetry: () => void;
}

export interface ViewsListItemProps {
  readonly label: string;
  readonly tags: readonly string[];
  readonly to: string;
}

export interface ViewsListItemContentProps {
  readonly isActive: boolean;
  readonly label: string;
  readonly tags: readonly string[];
}

export interface CustomViewsSectionProps {
  readonly createViewPath: (viewId: ViewId) => string;
  readonly onRetry: () => void;
  readonly state: LoadState;
  readonly views: readonly View[];
}
