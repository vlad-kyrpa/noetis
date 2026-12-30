import type { BackendResult } from '../../common/backend-client/types';

// Names every collection the backend exports, as it appears in the endpoint path.
export enum ExportCollection {
  Notes = 'notes',
  Tasks = 'tasks',
  Expenses = 'expenses',
  Views = 'views',
  Tags = 'tags',
  Events = 'events',
  EventTemplates = 'eventTemplates',
}

// One bounded slice of a collection; a `null` cursor means the collection is complete.
export interface ExportPage {
  readonly records: readonly unknown[];
  readonly nextCursor: string | null;
}

// Identifies which page of a collection to request.
export interface ListExportPageParams {
  readonly collection: ExportCollection;
  // The last id of the previous page; absent for the first page.
  readonly cursor?: string;
}

// Reads the export endpoint one small page at a time to stay within Worker query limits.
export interface ExportClient {
  readonly list: (params: ListExportPageParams) => BackendResult<ExportPage>;
}

// Holds every record of each collection, kept as received so the backup loses nothing.
export type ExportedCollections = Readonly<Record<ExportCollection, readonly unknown[]>>;

// The complete backup written to the downloaded file.
export type RecordsExport = ExportedCollections & { readonly exportedAt: string };

// Continues one collection from where the previous page stopped.
export interface FetchCollectionParams {
  readonly client: ExportClient;
  readonly collection: ExportCollection;
  readonly cursor?: string;
  // Pages already received, joined only once the collection is complete.
  readonly receivedPages: readonly (readonly unknown[])[];
}

// Inputs for building a backup; the timestamp is passed in so the builder stays pure.
export interface CreateRecordsExportParams {
  readonly client: ExportClient;
  readonly exportedAt: string;
}

// The backup the browser should save.
export interface DownloadRecordsExportParams {
  readonly recordsExport: RecordsExport;
}
