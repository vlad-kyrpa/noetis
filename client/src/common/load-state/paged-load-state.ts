import { LoadState, NextPageState } from './types';
import type {
  AppendUniqueRecordsParams,
  ApplyNextPageParams,
  IdentifiedRecord,
  LoadedPages,
  PagedView,
  ReadLoadedPagesParams,
  ResolvePagedViewParams,
} from './types';

// Joins a further page, skipping records already shown (one may have moved between requests).
export const appendUniqueRecords = <ListedRecord extends IdentifiedRecord>({
  pageRecords,
  shownRecords,
}: AppendUniqueRecordsParams<ListedRecord>): readonly ListedRecord[] => {
  const shownIds = new Set(shownRecords.map((record) => record.id));

  return [...shownRecords, ...pageRecords.filter((record) => !shownIds.has(record.id))];
};

// The pages extending this very first page; a newer first page starts over from itself.
export const readLoadedPages = <ListedRecord>({
  firstPage,
  loadedPages,
}: ReadLoadedPagesParams<ListedRecord>): LoadedPages<ListedRecord> =>
  loadedPages !== null && loadedPages.firstPage === firstPage
    ? loadedPages
    : {
        firstPage,
        nextCursor: firstPage.nextCursor,
        nextPageState: NextPageState.Idle,
        records: firstPage.records,
      };

// Asks for the next page. Returns the same object when there is nothing new to ask.
export const startNextPage = <ListedRecord>(
  loadedPages: LoadedPages<ListedRecord>,
): LoadedPages<ListedRecord> => {
  const isRequestNeeded =
    loadedPages.nextCursor !== null && loadedPages.nextPageState !== NextPageState.Loading;

  return isRequestNeeded ? { ...loadedPages, nextPageState: NextPageState.Loading } : loadedPages;
};

// Folds a next-page response in, unless the list has moved on since it was requested.
export const applyNextPage = <ListedRecord extends IdentifiedRecord>({
  cursor,
  firstPage,
  loadResult,
  loadedPages,
}: ApplyNextPageParams<ListedRecord>): LoadedPages<ListedRecord> | null => {
  const isAwaited = loadedPages?.firstPage === firstPage && loadedPages.nextCursor === cursor;

  if (loadedPages === null || !isAwaited) {
    return loadedPages;
  }

  if (!loadResult.ok) {
    return { ...loadedPages, nextPageState: NextPageState.Failed };
  }

  return {
    firstPage,
    nextCursor: loadResult.value.nextCursor,
    nextPageState: NextPageState.Idle,
    records: appendUniqueRecords({
      pageRecords: loadResult.value.records,
      shownRecords: loadedPages.records,
    }),
  };
};

// What a list renders. While the first page reloads, records stay but no further page is offered.
export const resolvePagedView = <ListedRecord>({
  loadedPages,
  state,
}: ResolvePagedViewParams<ListedRecord>): PagedView<ListedRecord> => {
  const isReady = state === LoadState.Ready;

  return {
    hasMore: isReady && loadedPages.nextCursor !== null,
    nextPageState: isReady ? loadedPages.nextPageState : NextPageState.Idle,
    records: loadedPages.records,
  };
};
