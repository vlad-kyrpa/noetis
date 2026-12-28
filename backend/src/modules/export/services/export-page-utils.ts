import { and, eq, gt } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

/**
 * Records per export request. Free Workers allow 50 D1 queries per invocation and D1 binds at most
 * 100 parameters per query, so pages stay well under both while relations are loaded in batches.
 */
export const EXPORT_PAGE_SIZE = 50;

/** Columns that scope a page to one user and order it by a stable identifier. */
export interface PageConditionParams {
  readonly idColumn: SQLiteColumn;
  readonly userIdColumn: SQLiteColumn;
  readonly userId: string;
  readonly cursor: string | undefined;
}

/** Selects the caller's records after the cursor, so every page continues the previous one. */
export const createPageCondition = ({
  idColumn,
  userIdColumn,
  userId,
  cursor,
}: PageConditionParams): SQL | undefined =>
  and(eq(userIdColumn, userId), cursor === undefined ? undefined : gt(idColumn, cursor));

/** A full page may have more records after it; a short page proves the collection is complete. */
export const resolveNextCursor = (rows: readonly { readonly id: string }[]): string | null =>
  rows.length === EXPORT_PAGE_SIZE ? (rows.at(-1)?.id ?? null) : null;
