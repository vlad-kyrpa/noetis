import { useCallback, useEffect, useState } from 'react';
import { ApiFailureKind } from '../api/types';
import type { ApiFailure } from '../api/types';
import type { Result } from '../result/types';
import { deliverUnlessAborted } from './deliver-unless-aborted';
import { LoadState } from './types';
import type {
  IdentifiedRecord,
  RecordLoadSnapshot,
  RecordLoadState,
  UseRecordLoadParams,
} from './types';

// The backend answers 404 for unknown ids and for another user's record alike.
const HTTP_NOT_FOUND = 404;

// Tells "this record does not exist" apart from failures worth a retry.
const isNotFoundFailure = (failure: ApiFailure): boolean =>
  failure.kind === ApiFailureKind.Http && failure.status === HTTP_NOT_FOUND;

interface ToRecordLoadSnapshotParams<LoadedRecord> {
  readonly generation: number;
  readonly id: string;
  readonly loadResult: Result<LoadedRecord, ApiFailure>;
}

// Turns a finished lookup into what the details page renders.
const toRecordLoadSnapshot = <LoadedRecord>({
  generation,
  id,
  loadResult,
}: ToRecordLoadSnapshotParams<LoadedRecord>): RecordLoadSnapshot<LoadedRecord> => ({
  generation,
  id,
  isMissing: !loadResult.ok && isNotFoundFailure(loadResult.error),
  record: loadResult.ok ? loadResult.value : null,
  state: loadResult.ok ? LoadState.Ready : LoadState.Failed,
});

/**
 * Loads one record by id for a details page. Switching records or reloading shows "loading"
 * until the matching response arrives; responses for a previous id are dropped.
 * Side effects: requests the record through `load` whenever the id or a reload changes.
 */
export function useRecordLoad<LoadedRecord extends IdentifiedRecord>({
  id,
  load,
}: UseRecordLoadParams<LoadedRecord>): RecordLoadState<LoadedRecord> {
  const [generation, setGeneration] = useState(0);
  const [snapshot, setSnapshot] = useState<RecordLoadSnapshot<LoadedRecord> | null>(null);

  useEffect(() => {
    const loadController = new AbortController();

    void deliverUnlessAborted({
      deliver: (loadResult) => setSnapshot(toRecordLoadSnapshot({ generation, id, loadResult })),
      pending: load(id),
      signal: loadController.signal,
    });

    return (): void => loadController.abort();
  }, [generation, id, load]);

  const reload = useCallback((): void => setGeneration((current) => current + 1), []);

  // Swaps in a record the caller already received (a save response) without a refetch or flash.
  const replaceRecord = useCallback((record: LoadedRecord): void => {
    setSnapshot((current) =>
      current === null || current.id !== record.id
        ? current
        : { ...current, isMissing: false, record, state: LoadState.Ready },
    );
  }, []);
  const isCurrent = snapshot !== null && snapshot.id === id && snapshot.generation === generation;

  return isCurrent
    ? {
        isMissing: snapshot.isMissing,
        record: snapshot.record,
        reload,
        replaceRecord,
        state: snapshot.state,
      }
    : { isMissing: false, record: null, reload, replaceRecord, state: LoadState.Loading };
}
