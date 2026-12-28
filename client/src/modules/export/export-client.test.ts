import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createPathWithQuery } from '../../common/api/http';
import { ApiFailureKind } from '../../common/api/types';
import type { HttpGetParams, HttpMethods } from '../../common/api/types';
import { createBackendClientFactory } from '../../common/backend-client/create-backend-client-factory';
import { fail, ok } from '../../common/result/result';
import { RefreshFailure } from '../../common/backend-client/types';
import { exportClientModule } from './export-client';
import { ExportCollection } from './types';
import type { ExportClient } from './types';

interface FakeExportBackend {
  readonly client: ExportClient;
  // The parameters of every GET that reached the transport.
  readonly sentGets: readonly HttpGetParams[];
}

// The real backend client in front of a transport that answers every GET with one value.
const createFakeExportBackend = (responseValue: unknown): FakeExportBackend => {
  const sentGets: HttpGetParams[] = [];

  // The export only reads.
  const rejectCall = async (): Promise<never> => {
    throw new Error('Unexpected call.');
  };

  const methods: HttpMethods = {
    delete: rejectCall,
    // Records the read, then answers with the scripted value.
    get: async (params) => {
      sentGets.push(params);

      return {
        response: new Response(JSON.stringify({ ok: true, value: responseValue })),
        sent: true,
      };
    },
    post: rejectCall,
    put: rejectCall,
  };
  const factory = createBackendClientFactory({
    // A signed-in session, so requests are sent.
    accessTokenFactory: () => 'access-token',
    baseUrl: '/api',
    methods,
    // No request here should need a refresh.
    refreshTokenFactory: async () => fail(RefreshFailure.NoRefreshToken),
  });

  return {
    client: exportClientModule.create(factory(exportClientModule.modulePath)),
    sentGets,
  };
};

// Renders the URL the transport would request.
const toRequestedUrl = ({ path, query }: HttpGetParams): string =>
  createPathWithQuery({ path, query });

/** Protects the wire contract: one path per collection, with the cursor only after page one. */
test('list requests the collection path and sends the cursor as a query', async () => {
  const { client, sentGets } = createFakeExportBackend({ records: [], nextCursor: null });
  const collections = Object.values(ExportCollection);

  await Promise.all(collections.map((collection) => client.list({ collection })));
  await client.list({ collection: ExportCollection.Notes, cursor: 'note 1&x' });

  assert.deepEqual(sentGets.map(toRequestedUrl), [
    ...collections.map((collection) => `/api/export/${collection}`),
    '/api/export/notes?cursor=note+1%26x',
  ]);
});

/** A backup must read fresh data, so no export request may opt into the response cache. */
test('list sends no cache key', async () => {
  const { client, sentGets } = createFakeExportBackend({ records: [], nextCursor: null });

  await Promise.all(
    Object.values(ExportCollection).flatMap((collection) => [
      client.list({ collection }),
      client.list({ collection, cursor: 'id-1' }),
    ]),
  );

  assert.equal(sentGets.length, Object.values(ExportCollection).length * 2);
  assert.deepEqual(
    sentGets.filter((sentGet) => sentGet.cacheKey !== undefined),
    [],
  );
});

/** Records pass through untouched, so fields unknown to this client survive the backup. */
test('list returns the records and cursor as received', async () => {
  const exportPage = {
    records: [{ id: 'note-1', unknownField: { nested: [1] } }, null],
    nextCursor: 'note-1',
  };
  const { client } = createFakeExportBackend(exportPage);

  assert.deepEqual(await client.list({ collection: ExportCollection.Notes }), ok(exportPage));
});

/** A malformed page must fail the export instead of silently truncating it. */
test('list rejects malformed pages', async () => {
  const malformedPages: readonly unknown[] = [
    null,
    'records',
    [],
    {},
    { nextCursor: null },
    { records: {}, nextCursor: null },
    { records: [] },
    { records: [], nextCursor: 1 },
  ];

  await Promise.all(
    malformedPages.map(async (malformedPage) => {
      const { client } = createFakeExportBackend(malformedPage);

      assert.deepEqual(
        await client.list({ collection: ExportCollection.Notes }),
        fail({ kind: ApiFailureKind.Decode }),
        JSON.stringify(malformedPage),
      );
    }),
  );
});
