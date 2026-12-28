import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { Database } from '../Database';

/** Represents an endpoint request part that intentionally carries no fields. */
export type EmptyObject = Record<never, never>;

/** Groups the IDs that must be added, retained, or removed during a collection update. */
export interface CollectionDiff<T> {
  readonly added: readonly T[];
  readonly retained: readonly T[];
  readonly removed: readonly T[];
}

export interface RouteHandlerDependencies {
  readonly databaseFactory: (binding: D1Database) => Database;
}

export interface ListCursor {
  readonly sortTime: Date;
  readonly id: string;
}

export interface ListPageRows<TRow> {
  readonly pageRows: readonly TRow[];
  readonly nextCursor: string | null;
}

export interface ListPage<TRecord> {
  readonly records: readonly TRecord[];
  readonly nextCursor: string | null;
}

export interface OwnedValue {
  readonly ownerId: string;
  readonly value: string;
}

export type ValuesByOwner = ReadonlyMap<string, readonly string[]>;

export interface ListOrderColumns {
  readonly sortColumn: SQLiteColumn;
  readonly idColumn: SQLiteColumn;
}

export interface CursorConditionParams extends ListOrderColumns {
  readonly cursor: ListCursor | undefined;
}

export interface SliceListPageParams<TRow> {
  readonly rows: readonly TRow[];
  readonly readSortTime: (row: TRow) => Date;
}

export interface ReadOwnedValuesParams {
  readonly valuesByOwner: ValuesByOwner;
  readonly ownerId: string;
}
