import { useCallback, useEffect, useState } from 'react';
import type { ApiFailure } from '../../../common/api/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { deliverUnlessAborted } from '../../../common/load-state/deliver-unless-aborted';
import { LoadState } from '../../../common/load-state/types';
import type { Result } from '../../../common/result/types';
import { viewsClientModule } from '../api/views-client';
import type { SavedViewsSnapshot, SavedViewsState, View, ViewType } from '../types';

const INITIAL_SNAPSHOT: SavedViewsSnapshot = { state: LoadState.Loading, views: [] };

// Turns a finished list request into what the views list renders.
const toSavedViewsSnapshot = (result: Result<readonly View[], ApiFailure>): SavedViewsSnapshot =>
  result.ok
    ? { state: LoadState.Ready, views: result.value }
    : { state: LoadState.Failed, views: [] };

// Marks the snapshot as loading without dropping the views already on screen.
const markLoading = (snapshot: SavedViewsSnapshot): SavedViewsSnapshot => ({
  ...snapshot,
  state: LoadState.Loading,
});

/**
 * Loads one area's saved views and lets the page reload them, e.g. after creating one.
 * Responses that arrive after a newer load started are ignored.
 */
export function useSavedViews(type: ViewType): SavedViewsState {
  const viewsClient = useModuleClient(viewsClientModule);
  const [snapshot, setSnapshot] = useState<SavedViewsSnapshot>(INITIAL_SNAPSHOT);
  const [loadGeneration, setLoadGeneration] = useState(0);

  useEffect(() => {
    const loadController = new AbortController();

    void deliverUnlessAborted({
      deliver: (listResult) => setSnapshot(toSavedViewsSnapshot(listResult)),
      pending: viewsClient.list({ type }),
      signal: loadController.signal,
    });

    return (): void => loadController.abort();
  }, [loadGeneration, type, viewsClient]);

  const reload = useCallback((): void => {
    setSnapshot(markLoading);
    setLoadGeneration((generation) => generation + 1);
  }, []);

  return { ...snapshot, reload };
}
