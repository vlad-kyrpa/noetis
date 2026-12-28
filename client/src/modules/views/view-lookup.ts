import { LoadState } from '../../common/load-state/types';
import { ViewEditStateKind } from './types';
import type { FindViewParams, ResolveViewEditStateParams, View, ViewEditState } from './types';

// A view that can be acted on: listed by a finished load, so never a stale or missing one.
export const findLoadedView = ({ viewId, views }: FindViewParams): View | undefined =>
  views.state === LoadState.Ready ? views.views.find((view) => view.id === viewId) : undefined;

// What the edit page shows. A view already in the list stays editable during a reload, so typed
// input is never thrown away; built-in ids are missing without waiting for the list.
export const resolveViewEditState = ({
  isBuiltInView,
  viewId,
  views,
}: ResolveViewEditStateParams): ViewEditState => {
  if (isBuiltInView) {
    return { kind: ViewEditStateKind.Missing };
  }

  const view = views.views.find((savedView) => savedView.id === viewId);

  if (view !== undefined) {
    return { kind: ViewEditStateKind.Ready, view };
  }

  if (views.state === LoadState.Loading) {
    return { kind: ViewEditStateKind.Loading };
  }

  return views.state === LoadState.Failed
    ? { kind: ViewEditStateKind.Failed }
    : { kind: ViewEditStateKind.Missing };
};
