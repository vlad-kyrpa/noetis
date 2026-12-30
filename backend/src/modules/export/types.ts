import type { Database } from '../Database';
import type { EventExportRecord, EventTemplateExportRecord } from '../events/types';
import type { ExpenseRecord } from '../expenses/types';
import type { Note } from '../notes/types';
import type { Tag } from '../tags/types';
import type { Task } from '../tasks/types';
import type { View } from '../views/types';

/**
 * Names every record collection a user can export, as it appears in the endpoint path.
 * A const object stands in for an enum because the backend compiles with `erasableSyntaxOnly`.
 */
export const ExportCollection = {
  Notes: 'notes',
  Tasks: 'tasks',
  Expenses: 'expenses',
  Views: 'views',
  Tags: 'tags',
  Events: 'events',
  EventTemplates: 'eventTemplates',
} as const;
/** One exportable collection name. */
export type ExportCollection = (typeof ExportCollection)[keyof typeof ExportCollection];

/** Maps each exportable collection to the public record shape it returns. */
export interface ExportRecordByCollection {
  readonly [ExportCollection.Notes]: Note;
  readonly [ExportCollection.Tasks]: Task;
  readonly [ExportCollection.Expenses]: ExpenseRecord;
  readonly [ExportCollection.Views]: View;
  readonly [ExportCollection.Tags]: Tag;
  readonly [ExportCollection.Events]: EventExportRecord;
  readonly [ExportCollection.EventTemplates]: EventTemplateExportRecord;
}

/** One bounded slice of a collection; a `null` cursor means the collection is complete. */
export interface ExportPage<TRecord> {
  readonly records: readonly TRecord[];
  readonly nextCursor: string | null;
}

/** Identifies which slice of one user's collection to read. */
export interface ExportPageQuery {
  readonly database: Database;
  readonly userId: string;
  /** The last identifier of the previous page; absent for the first page. */
  readonly cursor: string | undefined;
}

/** Reads one page of a collection with a fixed number of queries, whatever the page size. */
export type ExportPageLoader<TRecord> = (query: ExportPageQuery) => Promise<ExportPage<TRecord>>;

/** Requires a page loader for every exportable collection. */
export type ExportPageLoaders = {
  readonly [TCollection in ExportCollection]: ExportPageLoader<
    ExportRecordByCollection[TCollection]
  >;
};
