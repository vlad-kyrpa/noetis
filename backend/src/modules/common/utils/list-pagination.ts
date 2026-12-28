import { and, desc, eq, lt, lte, or } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { z } from 'zod';
import type { ListCursor, ListPageRows } from '../types';

/**
 * Records per list request. With one extra row to detect a further page, the relation lookups of
 * a page stay under the 100 bound parameters D1 allows per query.
 */
export const LIST_PAGE_SIZE = 50;
/** The extra row proves another page exists, so a full last page offers no empty continuation. */
export const LIST_QUERY_LIMIT = LIST_PAGE_SIZE + 1;

/** Bounds the decoding work spent on a client-supplied string. */
const MAX_CURSOR_LENGTH = 200;
/** The URL-safe base64 alphabet without padding. */
const CURSOR_PATTERN = /^[A-Za-z0-9_-]+$/;
/** Sort time in milliseconds, then the record id. */
const CURSOR_CONTENT_PATTERN = /^(\d+):(.+)$/;

/** Packs the position of a page's last record into an opaque, URL-safe string. */
export const encodeListCursor = ({ sortTime, id }: ListCursor): string =>
  btoa(`${sortTime.getTime()}:${id}`).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

/** Reads a cursor back; `null` for anything this server could not have produced. */
export const decodeListCursor = (encodedCursor: string): ListCursor | null => {
  // A base64 length of 4n + 1 cannot be decoded, and `atob` would throw on it.
  const isDecodable =
    encodedCursor.length <= MAX_CURSOR_LENGTH &&
    encodedCursor.length % 4 !== 1 &&
    CURSOR_PATTERN.test(encodedCursor);
  if (!isDecodable) return null;
  const content = atob(encodedCursor.replaceAll('-', '+').replaceAll('_', '/'));
  const [, time, id] = CURSOR_CONTENT_PATTERN.exec(content) ?? [];
  if (time === undefined || id === undefined) return null;
  const sortTime = new Date(Number(time));
  return Number.isNaN(sortTime.getTime()) ? null : { sortTime, id };
};

/** Validates the `cursor` query parameter of a list endpoint into its position. */
export const listCursorSchema = z.string().transform((encodedCursor, context): ListCursor => {
  const cursor = decodeListCursor(encodedCursor);
  if (cursor !== null) return cursor;
  context.addIssue({ code: 'custom', message: 'Invalid cursor' });
  return z.NEVER;
});

/** The columns a list is ordered by: a time, then the unique id that breaks its ties. */
export interface ListOrderColumns {
  readonly sortColumn: SQLiteColumn;
  readonly idColumn: SQLiteColumn;
}

/** Orders a list newest first, matching what its cursor condition continues from. */
export const createListOrder = ({ sortColumn, idColumn }: ListOrderColumns): readonly SQL[] => [
  desc(sortColumn),
  desc(idColumn),
];

/** Names the ordered columns and the position to continue after. */
export interface CursorConditionParams extends ListOrderColumns {
  readonly cursor: ListCursor | undefined;
}

/**
 * Selects the records ordered after the cursor; the first page adds no condition. The leading
 * upper bound lets the database seek into the sort index instead of filtering all of it.
 */
export const createCursorCondition = ({
  sortColumn,
  idColumn,
  cursor,
}: CursorConditionParams): SQL | undefined =>
  cursor === undefined
    ? undefined
    : and(
        lte(sortColumn, cursor.sortTime),
        or(
          lt(sortColumn, cursor.sortTime),
          and(eq(sortColumn, cursor.sortTime), lt(idColumn, cursor.id)),
        ),
      );

/** Names the fetched rows and how to read the time they are ordered by. */
export interface SliceListPageParams<TRow> {
  readonly rows: readonly TRow[];
  readonly readSortTime: (row: TRow) => Date;
}

/** Cuts the fetched rows to one page and derives where the next page starts. */
export const sliceListPage = <TRow extends { readonly id: string }>({
  rows,
  readSortTime,
}: SliceListPageParams<TRow>): ListPageRows<TRow> => {
  const pageRows = rows.slice(0, LIST_PAGE_SIZE);
  const lastRow = rows.length > LIST_PAGE_SIZE ? pageRows.at(-1) : undefined;
  return {
    pageRows,
    nextCursor:
      lastRow === undefined
        ? null
        : encodeListCursor({ sortTime: readSortTime(lastRow), id: lastRow.id }),
  };
};
