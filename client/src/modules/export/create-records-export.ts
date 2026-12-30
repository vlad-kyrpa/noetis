import type { BackendResult } from '../../common/backend-client/types';
import { ok } from '../../common/result/result';
import { ExportCollection } from './types';
import type {
  CreateRecordsExportParams,
  ExportClient,
  ExportedCollections,
  FetchCollectionParams,
  RecordsExport,
} from './types';

const EXPORT_COLLECTIONS = Object.values(ExportCollection);
const NO_RECORDS: readonly unknown[] = [];

// Collections fetched so far, keyed by collection.
type FetchedCollections = ReadonlyMap<ExportCollection, readonly unknown[]>;

// Follows the server cursor page by page; pages are joined once, at the end, to avoid re-copying.
const fetchCollection = async ({
  receivedPages,
  ...pageParams
}: FetchCollectionParams): BackendResult<readonly unknown[]> => {
  const page = await pageParams.client.list(pageParams);
  if (!page.ok) return page;

  const nextReceivedPages = [...receivedPages, page.value.records];
  return page.value.nextCursor === null
    ? ok(nextReceivedPages.flat())
    : fetchCollection({
        ...pageParams,
        cursor: page.value.nextCursor,
        receivedPages: nextReceivedPages,
      });
};

// Fetches collections one after another so only one small request is in flight at a time.
const fetchAllCollections = (client: ExportClient): BackendResult<FetchedCollections> =>
  EXPORT_COLLECTIONS.reduce<BackendResult<FetchedCollections>>(
    async (previousResult, collection) => {
      const fetchedSoFar = await previousResult;
      if (!fetchedSoFar.ok) return fetchedSoFar;

      const records = await fetchCollection({ client, collection, receivedPages: [] });
      return records.ok
        ? ok(new Map([...fetchedSoFar.value, [collection, records.value]]))
        : records;
    },
    Promise.resolve(ok(new Map<ExportCollection, readonly unknown[]>())),
  );

// Lists every collection explicitly, so adding a collection fails to compile until it is exported.
const createExportedCollections = (fetched: FetchedCollections): ExportedCollections => ({
  [ExportCollection.Notes]: fetched.get(ExportCollection.Notes) ?? NO_RECORDS,
  [ExportCollection.Tasks]: fetched.get(ExportCollection.Tasks) ?? NO_RECORDS,
  [ExportCollection.Expenses]: fetched.get(ExportCollection.Expenses) ?? NO_RECORDS,
  [ExportCollection.Views]: fetched.get(ExportCollection.Views) ?? NO_RECORDS,
  [ExportCollection.Tags]: fetched.get(ExportCollection.Tags) ?? NO_RECORDS,
  [ExportCollection.Events]: fetched.get(ExportCollection.Events) ?? NO_RECORDS,
  [ExportCollection.EventTemplates]: fetched.get(ExportCollection.EventTemplates) ?? NO_RECORDS,
});

// Builds a backup only after every collection has been fetched, so a partial file is never saved.
export const createRecordsExport = async ({
  client,
  exportedAt,
}: CreateRecordsExportParams): BackendResult<RecordsExport> => {
  const fetched = await fetchAllCollections(client);
  return fetched.ok ? ok({ exportedAt, ...createExportedCollections(fetched.value) }) : fetched;
};
