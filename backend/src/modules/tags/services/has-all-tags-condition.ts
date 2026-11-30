import { inArray, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';

/** Names a tagged record's id column and the link table that ties it to tags. */
export interface HasAllTagsConditionParams {
  /** The link table's column holding the tagged record's id, e.g. `noteTags.noteId`. */
  readonly linkRecordColumn: SQLiteColumn;
  readonly linkTable: SQLiteTable;
  /** The link table's column holding the tag id, e.g. `noteTags.tagId`. */
  readonly linkTagColumn: SQLiteColumn;
  /** The record table's id column, e.g. `notes.id`. */
  readonly recordIdColumn: SQLiteColumn;
  readonly tagIds: readonly string[];
}

/** Builds the "record carries all of these tags" condition; no required tags adds no condition. */
export const hasAllTagsCondition = ({
  linkRecordColumn,
  linkTable,
  linkTagColumn,
  recordIdColumn,
  tagIds,
}: HasAllTagsConditionParams): SQL | undefined =>
  tagIds.length === 0
    ? undefined
    : sql`${recordIdColumn} in (
        select ${linkRecordColumn}
        from ${linkTable}
        where ${inArray(linkTagColumn, [...tagIds])}
        group by ${linkRecordColumn}
        having count(distinct ${linkTagColumn}) = ${tagIds.length}
      )`;
