import type { ApiFailure, ListPageParams, RecordPage } from '../api/types';
import type { BackendResult } from '../backend-client/types';
import type { Result } from '../result/types';

// Lifecycle of one remote read, shared by every list and details panel. `Idle` means there is
// nothing to load yet, e.g. the search page before any search.
export enum LoadState {
  Idle,
  Loading,
  Ready,
  Failed,
}

export interface UseQueryLoadParams<Query, Value> {
  // What to show before the first answer, after a failure, and while nothing is asked.
  readonly emptyValue: Value;
  // Must be stable (module-level or memoized), or every render refetches.
  readonly load: (query: Query) => BackendResult<Value>;
  // `null` means nothing to fetch yet; the state stays `Idle`. Callers memoize it.
  readonly query: Query | null;
  // Increments on every search submit, so an identical query still refetches.
  readonly submission: number;
}

export interface QueryLoadState<Value> {
  readonly reload: () => void;
  readonly state: LoadState;
  readonly value: Value;
}

// Anything a details page loads by id and can replace after a save.
export interface IdentifiedRecord {
  readonly id: string;
}

export interface UseRecordLoadParams<LoadedRecord> {
  readonly id: string;
  // Must be stable (memoized), or every render refetches.
  readonly load: (id: string) => BackendResult<LoadedRecord>;
}

export interface RecordLoadState<LoadedRecord> {
  // True once the backend answered 404: the record is gone or belongs to someone else.
  readonly isMissing: boolean;
  readonly record: LoadedRecord | null;
  readonly reload: () => void;
  // Shows a record the caller already has (e.g. the response of a save) without refetching.
  readonly replaceRecord: (record: LoadedRecord) => void;
  readonly state: LoadState;
}

// One finished lookup, tagged with the id and generation it answers so stale results are hidden.
export interface RecordLoadSnapshot<LoadedRecord> {
  readonly generation: number;
  readonly id: string;
  readonly isMissing: boolean;
  readonly record: LoadedRecord | null;
  readonly state: LoadState;
}

// Lifecycle of the page after the ones shown; it never disturbs the records already there.
export enum NextPageState {
  Idle,
  Loading,
  Failed,
}

// The records shown so far, tied to the first page they extend.
export interface LoadedPages<ListedRecord> {
  readonly firstPage: RecordPage<ListedRecord>;
  readonly nextCursor: string | null;
  readonly nextPageState: NextPageState;
  readonly records: readonly ListedRecord[];
}

export interface UsePagedLoadParams<Query, ListedRecord> {
  // Must be stable (memoized), or every render refetches.
  readonly load: (params: ListPageParams<Query>) => BackendResult<RecordPage<ListedRecord>>;
  // `null` means nothing to fetch yet; the state stays `Idle`. Callers memoize it.
  readonly query: Query | null;
  readonly submission: number;
}

export interface PagedView<ListedRecord> {
  readonly hasMore: boolean;
  readonly nextPageState: NextPageState;
  readonly records: readonly ListedRecord[];
}

export interface PagedLoadState<ListedRecord> extends PagedView<ListedRecord> {
  // Also retries a failed next page; calling it again while loading does nothing.
  readonly loadMore: () => void;
  // Starts over from the first page.
  readonly reload: () => void;
  // Describes the first page only.
  readonly state: LoadState;
}

export interface AppendUniqueRecordsParams<ListedRecord> {
  readonly pageRecords: readonly ListedRecord[];
  readonly shownRecords: readonly ListedRecord[];
}

export interface ReadLoadedPagesParams<ListedRecord> {
  readonly firstPage: RecordPage<ListedRecord>;
  readonly loadedPages: LoadedPages<ListedRecord> | null;
}

export interface ApplyNextPageParams<ListedRecord> extends ReadLoadedPagesParams<ListedRecord> {
  // The cursor the response was requested with.
  readonly cursor: string;
  readonly loadResult: Result<RecordPage<ListedRecord>, ApiFailure>;
}

export interface ResolvePagedViewParams<ListedRecord> {
  readonly loadedPages: LoadedPages<ListedRecord>;
  readonly state: LoadState;
}
