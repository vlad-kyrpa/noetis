import { useCallback, useEffect, useState } from 'react';
import type { RecordPage } from '../api/types';
import type { BackendResult } from '../backend-client/types';
import { deliverUnlessAborted } from './deliver-unless-aborted';
import {
  applyNextPage,
  readLoadedPages,
  resolvePagedView,
  startNextPage,
} from './paged-load-state';
import { LoadState, NextPageState } from './types';
import type { IdentifiedRecord, LoadedPages, PagedLoadState, UsePagedLoadParams } from './types';
import { useQueryLoad } from './useQueryLoad';

// One stable object, so an idle or failed list never looks like a new first page.
const EMPTY_PAGE: RecordPage<never> = { nextCursor: null, records: [] };

/**
 * Loads a list page by page. The first page follows the query, submission and reload; further
 * pages are added on `loadMore` and discarded as soon as a new first page replaces theirs.
 * Side effects: requests a page through `load`.
 */
export function usePagedLoad<Query, ListedRecord extends IdentifiedRecord>({
  load,
  query,
  submission,
}: UsePagedLoadParams<Query, ListedRecord>): PagedLoadState<ListedRecord> {
  const loadFirstPage = useCallback(
    (listQuery: Query): BackendResult<RecordPage<ListedRecord>> => load({ query: listQuery }),
    [load],
  );
  const {
    reload,
    state,
    value: firstPage,
  } = useQueryLoad<Query, RecordPage<ListedRecord>>({
    emptyValue: EMPTY_PAGE,
    load: loadFirstPage,
    query,
    submission,
  });
  const [extendedPages, setExtendedPages] = useState<LoadedPages<ListedRecord> | null>(null);
  const loadedPages = readLoadedPages({ firstPage, loadedPages: extendedPages });
  // The request is driven by state, so repeated calls of `loadMore` still send it only once.
  const isNextPagePending =
    state === LoadState.Ready && loadedPages.nextPageState === NextPageState.Loading;
  const pendingCursor = isNextPagePending ? loadedPages.nextCursor : null;

  useEffect(() => {
    if (query === null || pendingCursor === null) {
      return undefined;
    }

    const loadController = new AbortController();

    void deliverUnlessAborted({
      // Merges into the latest state, so an outdated page can never replace a newer list.
      deliver: (loadResult) =>
        setExtendedPages((current) =>
          applyNextPage({
            cursor: pendingCursor,
            firstPage,
            loadResult,
            loadedPages: current,
          }),
        ),
      pending: load({ cursor: pendingCursor, query }),
      signal: loadController.signal,
    });

    return (): void => loadController.abort();
  }, [firstPage, load, pendingCursor, query]);

  const loadMore = useCallback((): void => {
    if (state === LoadState.Ready) {
      setExtendedPages((current) =>
        startNextPage(readLoadedPages({ firstPage, loadedPages: current })),
      );
    }
  }, [firstPage, state]);

  return { ...resolvePagedView({ loadedPages, state }), loadMore, reload, state };
}
