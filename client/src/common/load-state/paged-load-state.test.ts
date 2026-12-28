import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ApiFailureKind } from '../api/types';
import type { RecordPage } from '../api/types';
import { fail, ok } from '../result/result';
import {
  appendUniqueRecords,
  applyNextPage,
  readLoadedPages,
  resolvePagedView,
  startNextPage,
} from './paged-load-state';
import { LoadState, NextPageState } from './types';
import type { IdentifiedRecord, LoadedPages } from './types';

const FIRST_PAGE: RecordPage<IdentifiedRecord> = {
  nextCursor: 'cursor-1',
  records: [{ id: 'a' }, { id: 'b' }],
};
const SECOND_PAGE: RecordPage<IdentifiedRecord> = {
  nextCursor: null,
  records: [{ id: 'b' }, { id: 'c' }],
};

/** The pages as they are while the second one is on its way. */
const createLoadingPages = (): LoadedPages<IdentifiedRecord> =>
  startNextPage(readLoadedPages({ firstPage: FIRST_PAGE, loadedPages: null }));

/** Reads the ids of the records shown. */
const readIds = (records: readonly IdentifiedRecord[]): readonly string[] =>
  records.map((record) => record.id);

// Protects the list from showing a record twice after it moved between pages.
test('appendUniqueRecords keeps the shown record and drops its duplicate', () => {
  const joined = appendUniqueRecords({
    pageRecords: SECOND_PAGE.records,
    shownRecords: FIRST_PAGE.records,
  });

  assert.deepEqual(readIds(joined), ['a', 'b', 'c']);
});

// Protects the restart at page one after a changed query, submission or reload.
test('readLoadedPages drops pages that extend an older first page', () => {
  const loadedPages = createLoadingPages();
  const replacement: RecordPage<IdentifiedRecord> = { nextCursor: null, records: [{ id: 'z' }] };

  assert.equal(readLoadedPages({ firstPage: FIRST_PAGE, loadedPages }), loadedPages);
  assert.deepEqual(readLoadedPages({ firstPage: replacement, loadedPages }), {
    firstPage: replacement,
    nextCursor: null,
    nextPageState: NextPageState.Idle,
    records: replacement.records,
  });
});

// Protects against a double click requesting the same page twice.
test('startNextPage changes nothing while loading or after the last page', () => {
  const loadingPages = createLoadingPages();
  const lastPages = readLoadedPages({ firstPage: SECOND_PAGE, loadedPages: null });

  assert.equal(loadingPages.nextPageState, NextPageState.Loading);
  assert.equal(startNextPage(loadingPages), loadingPages);
  assert.equal(startNextPage(lastPages), lastPages);
});

// Protects the joined list and the end of it.
test('applyNextPage appends the page and takes over its cursor', () => {
  const nextPages = applyNextPage({
    cursor: 'cursor-1',
    firstPage: FIRST_PAGE,
    loadResult: ok(SECOND_PAGE),
    loadedPages: createLoadingPages(),
  });

  assert.deepEqual(readIds(nextPages?.records ?? []), ['a', 'b', 'c']);
  assert.equal(nextPages?.nextCursor, null);
  assert.equal(nextPages?.nextPageState, NextPageState.Idle);
});

// Protects the records already shown, and the retry.
test('applyNextPage keeps the records after a failure, which can be retried', () => {
  const failedPages = applyNextPage({
    cursor: 'cursor-1',
    firstPage: FIRST_PAGE,
    loadResult: fail({ kind: ApiFailureKind.Network }),
    loadedPages: createLoadingPages(),
  });

  assert.equal(failedPages?.records, FIRST_PAGE.records);
  assert.equal(failedPages?.nextPageState, NextPageState.Failed);
  assert.equal(failedPages?.nextCursor, 'cursor-1');
  assert.equal(failedPages && startNextPage(failedPages).nextPageState, NextPageState.Loading);
});

// Protects a newer query from a slow response of an older one.
test('applyNextPage ignores a late response', () => {
  const loadedPages = createLoadingPages();
  const lateForFirstPage = applyNextPage({
    cursor: 'cursor-1',
    firstPage: { ...FIRST_PAGE },
    loadResult: ok(SECOND_PAGE),
    loadedPages,
  });
  const lateForCursor = applyNextPage({
    cursor: 'cursor-0',
    firstPage: FIRST_PAGE,
    loadResult: ok(SECOND_PAGE),
    loadedPages,
  });

  assert.equal(lateForFirstPage, loadedPages);
  assert.equal(lateForCursor, loadedPages);
});

// Protects the button: it shows only when the first page is current and more exists.
test('resolvePagedView offers more only for a ready list', () => {
  const loadedPages = createLoadingPages();

  assert.deepEqual(resolvePagedView({ loadedPages, state: LoadState.Ready }), {
    hasMore: true,
    nextPageState: NextPageState.Loading,
    records: FIRST_PAGE.records,
  });
  assert.deepEqual(resolvePagedView({ loadedPages, state: LoadState.Loading }), {
    hasMore: false,
    nextPageState: NextPageState.Idle,
    records: FIRST_PAGE.records,
  });
});
