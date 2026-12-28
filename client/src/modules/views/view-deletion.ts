import { ViewDeletionPhase } from './types';
import type { ResolveViewDeletionParams, ViewDeletionState, ViewId } from './types';

// No confirmation asked for yet on this view.
export const createIdleViewDeletion = (viewId: ViewId): ViewDeletionState => ({
  failureMessage: null,
  phase: ViewDeletionPhase.Idle,
  viewId,
});

// Drops a confirmation opened on another view; the same object back means nothing changed.
export const resolveViewDeletion = ({
  deletion,
  viewId,
}: ResolveViewDeletionParams): ViewDeletionState =>
  deletion.viewId === viewId ? deletion : createIdleViewDeletion(viewId);
