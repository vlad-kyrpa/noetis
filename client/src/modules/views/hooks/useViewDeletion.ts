import { useState } from 'react';
import type { ViewDeletionModel, ViewId } from '../types';
import { createIdleViewDeletion, resolveViewDeletion } from '../view-deletion';

/**
 * Holds the delete confirmation of the open view. It is reset while rendering, not in an effect,
 * so another view never shows this one's confirmation, not even for one frame.
 */
export function useViewDeletion(viewId: ViewId): ViewDeletionModel {
  const [storedDeletion, setDeletion] = useState(() => createIdleViewDeletion(viewId));
  const deletion = resolveViewDeletion({ deletion: storedDeletion, viewId });

  if (deletion !== storedDeletion) {
    setDeletion(deletion);
  }

  return { deletion, setDeletion };
}
