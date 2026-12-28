import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { CacheKey, HttpNotSentReason } from '../api/types';
import type { HttpMethods, HttpRequestResult, HttpResponseResult } from '../api/types';
import { createBackendClientFactory } from '../backend-client/create-backend-client-factory';
import { ok } from '../result/result';
import { createCachedHttpMethods } from './create-cached-http-methods';
import { createResponseCache } from './create-response-cache';

const PATH = '/api/tasks';
const LIFETIME_MS = 1000;

type Answer = () => Promise<HttpRequestResult>;

interface FakeBackend {
  readonly methods: HttpMethods;
  // Every request that reached the fake server, as "VERB path".
  readonly sentRequests: string[];
}

interface SentResultParams {
  readonly status?: number;
  readonly value: unknown;
}

interface Deferred {
  readonly answer: Promise<HttpResponseResult>;
  readonly resolve: (result: HttpResponseResult) => void;
}

// A successful API response carrying the given value.
const createSentResult = ({ status = 200, value }: SentResultParams): HttpResponseResult => ({
  response: new Response(JSON.stringify({ ok: true, value }), { status }),
  sent: true,
});

const NETWORK_RESULT: HttpResponseResult = {
  cause: new Error('offline'),
  reason: HttpNotSentReason.Network,
  sent: false,
};

const INVALID_RESULT: HttpRequestResult = {
  issues: { title: 'Required.' },
  reason: HttpNotSentReason.Invalid,
  sent: false,
};

// Records each request and lets the test decide how the server answers it.
const createFakeBackend = (answer: Answer): FakeBackend => {
  const sentRequests: string[] = [];

  // Logs one request before answering it.
  const recordRequest = (request: string): Promise<HttpRequestResult> => {
    sentRequests.push(request);

    return answer();
  };

  return {
    methods: {
      // Each verb is logged by name, so tests can tell reads from writes.
      delete: ({ path }) => recordRequest(`DELETE ${path}`),
      // The fake never answers a GET with a validation failure.
      get: ({ path }) => recordRequest(`GET ${path}`) as Promise<HttpResponseResult>,
      // Logged as a write.
      post: ({ path }) => recordRequest(`POST ${path}`),
      // Logged as a write.
      put: ({ path }) => recordRequest(`PUT ${path}`),
    },
    sentRequests,
  };
};

// Nothing expires in these tests; expiry is covered with the cache itself.
const readFrozenTime = (): number => 0;

// Puts a new cache with a frozen clock in front of the fake server.
const createCachedBackend = (answer: Answer): FakeBackend => {
  const { methods, sentRequests } = createFakeBackend(answer);
  const cache = createResponseCache({ lifetimeMs: LIFETIME_MS, now: readFrozenTime });

  return { methods: createCachedHttpMethods({ cache, methods }), sentRequests };
};

// A server answer the test releases by hand, to order requests precisely.
const createDeferred = (): Deferred => {
  const resolvers: Array<(result: HttpResponseResult) => void> = [];
  const answer = new Promise<HttpResponseResult>((resolve) => resolvers.push(resolve));

  return {
    answer,
    // Releases the answer to whoever is waiting for it.
    resolve: (result) => resolvers.forEach((resolve) => resolve(result)),
  };
};

// Reads the response text of a GET, failing the test when nothing was sent.
const readBody = async (pending: Promise<HttpResponseResult>): Promise<string> => {
  const result = await pending;
  assert.ok(result.sent);

  return result.response.text();
};

/** The second identical read must not reach the server, and both bodies stay readable. */
test('a cached GET is served without a second request', async () => {
  const { methods, sentRequests } = createCachedBackend(async () =>
    createSentResult({ value: 'first' }),
  );
  const params = { cacheKey: CacheKey.Tasks, path: PATH };

  const bodies = [
    await readBody(methods.get(params)),
    await readBody(methods.get(params)),
    await readBody(methods.get(params)),
  ];

  assert.equal(new Set(bodies).size, 1);
  assert.equal(sentRequests.length, 1);
});

/** Filters are part of the identity of a response. */
test('different queries are cached separately', async () => {
  const { methods, sentRequests } = createCachedBackend(async () =>
    createSentResult({ value: [] }),
  );

  await methods.get({ cacheKey: CacheKey.Tasks, path: PATH, query: { status: 'done' } });
  await methods.get({ cacheKey: CacheKey.Tasks, path: PATH, query: { status: 'undone' } });
  await methods.get({ cacheKey: CacheKey.Tasks, path: PATH });

  assert.equal(sentRequests.length, 3);
});

/** Caching is opt-in, so session checks and exports always ask the server. */
test('a GET without a cache key is never cached', async () => {
  const { methods, sentRequests } = createCachedBackend(async () =>
    createSentResult({ value: [] }),
  );

  await methods.get({ path: PATH });
  await methods.get({ path: PATH });

  assert.equal(sentRequests.length, 2);
});

/** Retry must reach the server after any failure, including a body that cannot be parsed. */
test('failed responses are not cached', async () => {
  const failures: ReadonlyArray<() => HttpResponseResult> = [
    () => createSentResult({ status: 401, value: null }),
    () => createSentResult({ status: 500, value: null }),
    () => NETWORK_RESULT,
    () => ({ response: new Response('<html>'), sent: true }),
  ];

  await Promise.all(
    failures.map(async (createFailure) => {
      const { methods, sentRequests } = createCachedBackend(async () => createFailure());

      await methods.get({ cacheKey: CacheKey.Tasks, path: PATH });
      await methods.get({ cacheKey: CacheKey.Tasks, path: PATH });

      assert.equal(sentRequests.length, 2);
    }),
  );
});

/** Any mutation that may have changed the server must force the next read to ask again. */
test('mutations clear their keys unless validation stopped them', async () => {
  const outcomes = [
    { expectedReads: 2, result: createSentResult({ value: null }) },
    { expectedReads: 2, result: createSentResult({ status: 500, value: null }) },
    { expectedReads: 2, result: NETWORK_RESULT },
    { expectedReads: 1, result: INVALID_RESULT },
  ];
  const clearCacheKeys = [CacheKey.Tasks];
  // Accepts every body, so only the scripted outcome decides.
  const validator = (): Record<string, string> => ({});
  const mutations: ReadonlyArray<(methods: HttpMethods) => Promise<HttpRequestResult>> = [
    (methods) => methods.post({ body: {}, clearCacheKeys, path: PATH, validator }),
    (methods) => methods.put({ body: {}, clearCacheKeys, path: PATH, validator }),
    (methods) => methods.delete({ clearCacheKeys, path: PATH }),
  ];

  await Promise.all(
    outcomes.flatMap(({ expectedReads, result }) =>
      mutations.map(async (mutate) => {
        const answers = [createSentResult({ value: [] }), result, createSentResult({ value: [] })];
        const { methods, sentRequests } = createCachedBackend(
          async () => answers.shift() ?? NETWORK_RESULT,
        );

        await methods.get({ cacheKey: CacheKey.Tasks, path: PATH });
        await mutate(methods);
        await methods.get({ cacheKey: CacheKey.Tasks, path: PATH });

        const reads = sentRequests.filter((request) => request.startsWith('GET'));
        assert.equal(reads.length, expectedReads);
      }),
    ),
  );
});

/** A slow read that began before a mutation must not bring the old data back. */
test('a GET overtaken by a clear is not stored', async () => {
  const slowRead = createDeferred();
  const answers = [slowRead.answer, Promise.resolve(createSentResult({ value: null }))];
  const { methods, sentRequests } = createCachedBackend(
    () => answers.shift() ?? Promise.resolve(createSentResult({ value: 'new' })),
  );
  const params = { cacheKey: CacheKey.Tasks, path: PATH };

  const pendingRead = methods.get(params);
  await methods.delete({ clearCacheKeys: [CacheKey.Tasks], path: PATH });
  slowRead.resolve(createSentResult({ value: 'old' }));
  await pendingRead;

  assert.match(await readBody(methods.get(params)), /new/);
  assert.equal(sentRequests.length, 3);
});

/** The options must survive the backend client, and its 401 retry must still work. */
test('the backend client forwards cache options and still retries after a refresh', async () => {
  const answers = [
    createSentResult({ status: 401, value: null }),
    createSentResult({ value: 'first' }),
    createSentResult({ value: 'saved' }),
    createSentResult({ value: 'second' }),
  ];
  const { methods, sentRequests } = createCachedBackend(
    async () => answers.shift() ?? NETWORK_RESULT,
  );
  const tokens = { current: 'stale' };
  const client = createBackendClientFactory({
    // Reads the latest token, as the real session does.
    accessTokenFactory: () => tokens.current,
    baseUrl: '/api',
    methods,
    // Rotates the token, so the retry can succeed.
    refreshTokenFactory: async () => {
      tokens.current = 'fresh';

      return ok({ accessToken: 'fresh', refreshToken: 'refresh' });
    },
  })('/tasks');
  // Reads the list through the cache as a feature module does.
  const listTasks = (): ReturnType<typeof client.get<string>> =>
    client.get({
      cacheKey: CacheKey.Tasks,
      // Accepts only the text this fake server sends.
      decode: (value) => (typeof value === 'string' ? value : undefined),
      path: '',
    });

  assert.deepEqual(await listTasks(), ok('first'));
  assert.deepEqual(await listTasks(), ok('first'));
  await client.delete({
    clearCacheKeys: [CacheKey.Tasks],
    // The answer to the delete does not matter here.
    decode: (value) => value,
    path: '',
  });
  assert.deepEqual(await listTasks(), ok('second'));
  assert.equal(sentRequests.length, 4);
});
