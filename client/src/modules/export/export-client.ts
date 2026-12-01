import { isRecord } from '../../common/api/decoders';
import type { Decoder } from '../../common/api/types';
import type { BackendClient, ModuleClientDefinition } from '../../common/backend-client/types';
import type { ExportClient, ExportPage } from './types';

// Checks only the page envelope; records stay untouched so the backup keeps every field.
const decodeExportPage: Decoder<ExportPage> = (value) =>
  isRecord(value) &&
  Array.isArray(value.records) &&
  (value.nextCursor === null || typeof value.nextCursor === 'string')
    ? { records: value.records, nextCursor: value.nextCursor }
    : undefined;

// Scopes the export endpoint to the authenticated session.
const createExportClient = (client: BackendClient): ExportClient => ({
  list: ({ collection, cursor }) =>
    client.get({ path: collection, query: { cursor }, decode: decodeExportPage }),
});

// Registers the export client under the backend's `/export` module path.
export const exportClientModule: ModuleClientDefinition<ExportClient> = {
  create: createExportClient,
  modulePath: '/export',
};
