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

/** The position after which a list page continues: the sort time and id of the last record. */
export interface ListCursor {
  readonly sortTime: Date;
  readonly id: string;
}

/** One page of rows before their relations are attached. */
export interface ListPageRows<TRow> {
  readonly pageRows: readonly TRow[];
  readonly nextCursor: string | null;
}

/** The value of a list endpoint; a `null` cursor means there are no further records. */
export interface ListPage<TRecord> {
  readonly records: readonly TRecord[];
  readonly nextCursor: string | null;
}

/** Associates a related value with the record that owns it, as read from a link table. */
export interface OwnedValue {
  readonly ownerId: string;
  readonly value: string;
}

/** Related values grouped by the identifier of the record that owns them. */
export type ValuesByOwner = ReadonlyMap<string, readonly string[]>;

/** The columns a list is ordered by: a time, then the unique id that breaks its ties. */
export interface ListOrderColumns {
  readonly sortColumn: SQLiteColumn;
  readonly idColumn: SQLiteColumn;
}

/** Names the ordered columns and the position to continue after. */
export interface CursorConditionParams extends ListOrderColumns {
  readonly cursor: ListCursor | undefined;
}

/** Names the fetched rows and how to read the time they are ordered by. */
export interface SliceListPageParams<TRow> {
  readonly rows: readonly TRow[];
  readonly readSortTime: (row: TRow) => Date;
}

/** Identifies one owner's values within grouped relations. */
export interface ReadOwnedValuesParams {
  readonly valuesByOwner: ValuesByOwner;
  readonly ownerId: string;
}
