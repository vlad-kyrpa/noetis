import { strict as assert } from 'node:assert';
import test from 'node:test';
import {
  LIST_PAGE_SIZE,
  decodeListCursor,
  encodeListCursor,
  listCursorSchema,
  sliceListPage,
} from './list-pagination';
import { success } from './result';

/** Builds rows one millisecond apart, newest first, as a list query returns them. */
const createRows = (count: number): readonly { readonly id: string; readonly updatedAt: Date }[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `id-${index}`,
    updatedAt: new Date(1_000_000 - index),
  }));

/** Slices rows by their update time. */
const sliceRows = (count: number): ReturnType<typeof sliceListPage> =>
  sliceListPage({
    rows: createRows(count),
    readSortTime: (row) => row.updatedAt,
  });

/** Verifies a cursor survives the round trip and stays safe inside a URL. */
test('decodeListCursor reads what encodeListCursor wrote', () => {
  const cursor = { sortTime: new Date('2026-11-02T12:00:00.123Z'), id: 'a-b:c?>~' };
  const encoded = encodeListCursor(cursor);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeListCursor(encoded), success(cursor));
});

/** Verifies damaged cursors are reported instead of throwing or matching anything. */
test('decodeListCursor rejects malformed cursors', () => {
  const malformed = [
    '',
    '!!!',
    'a',
    btoa('no-separator'),
    btoa(':id'),
    btoa('12:'),
    btoa('1.5:id'),
    btoa('99999999999999999:id'),
    'A'.repeat(600),
  ];
  malformed.forEach((cursor) => {
    assert.equal(decodeListCursor(cursor).ok, false, cursor);
    assert.equal(listCursorSchema.safeParse(cursor).success, false, cursor);
  });
});

/** Verifies the extra row only signals that another page exists. */
test('sliceListPage drops the extra row and continues after the last returned one', () => {
  const { pageRows, nextCursor } = sliceRows(LIST_PAGE_SIZE + 1);
  assert.equal(pageRows.length, LIST_PAGE_SIZE);
  assert.deepEqual(
    decodeListCursor(nextCursor ?? ''),
    success({
      id: `id-${LIST_PAGE_SIZE - 1}`,
      sortTime: new Date(1_000_000 - (LIST_PAGE_SIZE - 1)),
    }),
  );
});

/** Verifies an exactly full last page offers no empty continuation. */
test('sliceListPage ends the list when no extra row was found', () => {
  assert.equal(sliceRows(LIST_PAGE_SIZE).nextCursor, null);
  assert.equal(sliceRows(LIST_PAGE_SIZE).pageRows.length, LIST_PAGE_SIZE);
  assert.deepEqual(sliceRows(0), { pageRows: [], nextCursor: null });
});
