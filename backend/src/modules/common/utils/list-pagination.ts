import { and, desc, eq, lt, lte, or } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { z } from 'zod';
import type {
  CursorConditionParams,
  ListCursor,
  ListOrderColumns,
  ListPage,
  ListPageRows,
  SliceListPageParams,
} from '../types';
import { failure, success } from './result';
import type { Result } from './result';

export const LIST_PAGE_SIZE = 50;
export const LIST_QUERY_LIMIT = LIST_PAGE_SIZE + 1;
export const EMPTY_LIST_PAGE: ListPage<never> = { records: [], nextCursor: null };

const INVALID_CURSOR_ERROR = 'Invalid cursor';

const MAX_CURSOR_LENGTH = 200;
const UNPADDED_URL_SAFE_BASE64_PATTERN = /^[A-Za-z0-9_-]+$/;
const SORT_TIME_AND_ID_PATTERN = /^(\d+):(.+)$/;

/** Packs the position of a page's last record into an opaque, URL-safe string. */
export const encodeListCursor = ({ sortTime, id }: ListCursor): string =>
  btoa(`${sortTime.getTime()}:${id}`).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

/** Rejects what `atob` would throw on, such as any base64 text of length 4n + 1. */
const isDecodableCursor = (encodedCursor: string): boolean =>
  encodedCursor.length <= MAX_CURSOR_LENGTH &&
  encodedCursor.length % 4 !== 1 &&
  UNPADDED_URL_SAFE_BASE64_PATTERN.test(encodedCursor);

/** Reads a cursor back; fails for anything this server could not have produced. */
export const decodeListCursor = (encodedCursor: string): Result<ListCursor> => {
  if (!isDecodableCursor(encodedCursor)) return failure(INVALID_CURSOR_ERROR);
  const decodedCursor = atob(encodedCursor.replaceAll('-', '+').replaceAll('_', '/'));
  const [, sortTimeText, id] = SORT_TIME_AND_ID_PATTERN.exec(decodedCursor) ?? [];
  if (sortTimeText === undefined || id === undefined) return failure(INVALID_CURSOR_ERROR);
  const sortTime = new Date(Number(sortTimeText));
  return Number.isNaN(sortTime.getTime())
    ? failure(INVALID_CURSOR_ERROR)
    : success({ sortTime, id });
};

export const listCursorSchema = z.string().transform((encodedCursor, context): ListCursor => {
  const cursorResult = decodeListCursor(encodedCursor);
  if (cursorResult.ok) return cursorResult.value;
  context.addIssue({ code: 'custom', message: cursorResult.error });
  return z.NEVER;
});

/** Orders a list newest first, matching what its cursor condition continues from. */
export const createListOrder = ({ sortColumn, idColumn }: ListOrderColumns): readonly SQL[] => [
  desc(sortColumn),
  desc(idColumn),
];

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

/**
 * Cuts the fetched rows to one page and derives where the next page starts. The one row fetched
 * beyond the page proves that another page exists, so a full last page offers no empty one.
 */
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
