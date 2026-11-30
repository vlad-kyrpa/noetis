import { useCallback, useEffect, useState } from 'react';
import { deliverUnlessAborted } from './deliver-unless-aborted';
import { LoadState } from './types';
import type { QueryLoadState, UseQueryLoadParams } from './types';

// One finished load, tagged with the request it answers so stale results are never shown.
interface QueryLoadSnapshot<Query, Value> {
  readonly generation: number;
  readonly query: Query;
  readonly state: LoadState;
  readonly submission: number;
  readonly value: Value;
}

interface IsSnapshotCurrentParams<Query, Value> {
  readonly generation: number;
  readonly query: Query;
  readonly snapshot: QueryLoadSnapshot<Query, Value> | null;
  readonly submission: number;
}

// True when the snapshot answers exactly the request the caller is making now.
const isSnapshotCurrent = <Query, Value>({
  generation,
  query,
  snapshot,
  submission,
}: IsSnapshotCurrentParams<Query, Value>): boolean =>
  snapshot !== null &&
  snapshot.query === query &&
  snapshot.submission === submission &&
  snapshot.generation === generation;

/**
 * Loads one remote value whenever the query identity or the submission changes, keeping the
 * previous value on screen while reloading. A newer request aborts the older one's update.
 */
export function useQueryLoad<Query, Value>({
  emptyValue,
  load,
  query,
  submission,
}: UseQueryLoadParams<Query, Value>): QueryLoadState<Value> {
  const [generation, setGeneration] = useState(0);
  const [snapshot, setSnapshot] = useState<QueryLoadSnapshot<Query, Value> | null>(null);

  useEffect(() => {
    if (query === null) {
      return undefined;
    }

    const loadController = new AbortController();

    void deliverUnlessAborted({
      deliver: (loadResult) =>
        setSnapshot({
          generation,
          query,
          state: loadResult.ok ? LoadState.Ready : LoadState.Failed,
          submission,
          value: loadResult.ok ? loadResult.value : emptyValue,
        }),
      pending: load(query),
      signal: loadController.signal,
    });

    return (): void => loadController.abort();
  }, [emptyValue, generation, load, query, submission]);

  const reload = useCallback((): void => setGeneration((current) => current + 1), []);

  if (query === null) {
    return { reload, state: LoadState.Idle, value: emptyValue };
  }

  return isSnapshotCurrent({ generation, query, snapshot, submission })
    ? { reload, state: snapshot?.state ?? LoadState.Loading, value: snapshot?.value ?? emptyValue }
    : { reload, state: LoadState.Loading, value: snapshot?.value ?? emptyValue };
}
