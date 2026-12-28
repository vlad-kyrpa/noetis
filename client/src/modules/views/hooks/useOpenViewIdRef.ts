import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { ViewId } from '../types';

/**
 * Tells work that finishes later which view is on screen by then; `null` once the panel is gone.
 */
export function useOpenViewIdRef(viewId: ViewId): RefObject<ViewId | null> {
  const openViewIdRef = useRef<ViewId | null>(viewId);

  useLayoutEffect(() => {
    openViewIdRef.current = viewId;

    return (): void => {
      openViewIdRef.current = null;
    };
  }, [viewId]);

  return openViewIdRef;
}
