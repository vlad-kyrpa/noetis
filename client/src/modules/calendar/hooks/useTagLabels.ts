import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { QueryLoadState } from '../../../common/load-state/types';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { tagLabelsClientModule } from '../api/tag-labels-client';

const NO_LABELS: readonly string[] = [];
const NO_SUBMISSION = 0;
const ALL_TAGS_QUERY = 'all';

/**
 * Loads the labels the tag filter offers.
 * Side effects: requests the tags on mount and on reload.
 */
export function useTagLabels(): QueryLoadState<readonly string[]> {
  const tagLabelsClient = useModuleClient(tagLabelsClientModule);
  const loadLabels = useCallback(
    (): BackendResult<readonly string[]> => tagLabelsClient.list(),
    [tagLabelsClient],
  );

  return useQueryLoad({
    emptyValue: NO_LABELS,
    load: loadLabels,
    query: ALL_TAGS_QUERY,
    submission: NO_SUBMISSION,
  });
}
