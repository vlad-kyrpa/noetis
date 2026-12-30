import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { createPathWithQuery } from '../../../common/api/http';
import { ApiFailureKind, HttpMethod, HttpNotSentReason } from '../../../common/api/types';
import type { HttpMethods, HttpSentResult } from '../../../common/api/types';
import { createBackendClientFactory } from '../../../common/backend-client/create-backend-client-factory';
import { RefreshFailure } from '../../../common/backend-client/types';
import { createCachedHttpMethods } from '../../../common/http-cache/create-cached-http-methods';
import { createResponseCache } from '../../../common/http-cache/create-response-cache';
import type { ResponseCache } from '../../../common/http-cache/types';
import { fail, ok } from '../../../common/result/result';
import type { PreferencesClient } from '../types';
import { preferencesClientModule } from './preferences-client';

interface SentRequest {
  readonly body?: unknown;
  readonly method: HttpMethod;
  readonly url: string;
}

interface FakeBackend {
  readonly cache: ResponseCache;
  readonly client: PreferencesClient;
  readonly sentRequests: readonly SentRequest[];
}

// The real client and cache in front of a transport that answers every request with one value.
const createFakeBackend = (responseValue: unknown): FakeBackend => {
  const sentRequests: SentRequest[] = [];
  const cache = createResponseCache({ lifetimeMs: 1000, now: () => 0 });

  // Answers like the backend's success envelope.
  const answer = (): HttpSentResult => ({
    response: new Response(JSON.stringify({ ok: true, value: responseValue })),
    sent: true,
  });

  // Endpoints these tests never call.
  const rejectCall = async (): Promise<never> => {
    throw new Error('Unexpected call.');
  };

  const methods: HttpMethods = {
    delete: rejectCall,
    get: async ({ path, query }) => {
      sentRequests.push({ method: HttpMethod.Get, url: createPathWithQuery({ path, query }) });

      return answer();
    },
    post: rejectCall,
    put: async ({ body, path, validator }) => {
      const issues = validator(body);

      if (Object.keys(issues).length > 0) {
        return { issues, reason: HttpNotSentReason.Invalid, sent: false };
      }

      sentRequests.push({ body, method: HttpMethod.Put, url: path });

      return answer();
    },
  };
  const factory = createBackendClientFactory({
    accessTokenFactory: () => 'access-token',
    baseUrl: '/api',
    methods: createCachedHttpMethods({ cache, methods }),
    refreshTokenFactory: async () => fail(RefreshFailure.NoRefreshToken),
  });

  return {
    cache,
    client: preferencesClientModule.create(factory(preferencesClientModule.modulePath)),
    sentRequests,
  };
};

const FETCH: SentRequest = {
  method: HttpMethod.Get,
  url: '/api/preferences?timeZone=Europe%2FBerlin',
};

describe('when the preferences are read', () => {
  it('sends the browser zone and returns the stored one', async () => {
    const { client, sentRequests } = createFakeBackend({ timeZone: 'Asia/Tokyo' });

    const preferencesResult = await client.get('Europe/Berlin');

    assert.deepStrictEqual(preferencesResult, ok({ timeZone: 'Asia/Tokyo' }));
    assert.deepStrictEqual(sentRequests, [FETCH]);
  });

  it('reuses the answer while the same user stays signed in', async () => {
    const { client, sentRequests } = createFakeBackend({ timeZone: 'Asia/Tokyo' });

    await client.get('Europe/Berlin');
    await client.get('Europe/Berlin');

    assert.deepStrictEqual(sentRequests, [FETCH]);
  });

  it('asks again after the cache is cleared for another user', async () => {
    const { cache, client, sentRequests } = createFakeBackend({ timeZone: 'Asia/Tokyo' });

    await client.get('Europe/Berlin');
    cache.clearAll();
    await client.get('Europe/Berlin');

    assert.deepStrictEqual(sentRequests, [FETCH, FETCH]);
  });

  const malformedAnswers = new Map<string, unknown>([
    ['rejects an answer that is not an object', 'UTC'],
    ['rejects a null answer', null],
    ['rejects an answer without a time zone', {}],
    ['rejects a time zone that is not text', { timeZone: 1 }],
  ]);

  for (const [behaviour, responseValue] of malformedAnswers) {
    it(behaviour, async () => {
      const { client } = createFakeBackend(responseValue);

      assert.deepStrictEqual(await client.get('UTC'), fail({ kind: ApiFailureKind.Decode }));
    });
  }
});

describe('when the preferences are saved', () => {
  it('puts the zone and returns the saved one', async () => {
    const { client, sentRequests } = createFakeBackend({ timeZone: 'Asia/Tokyo' });

    const updateResult = await client.update({ timeZone: 'Asia/Tokyo' });

    assert.deepStrictEqual(updateResult, ok({ timeZone: 'Asia/Tokyo' }));
    assert.deepStrictEqual(sentRequests, [
      { body: { timeZone: 'Asia/Tokyo' }, method: HttpMethod.Put, url: '/api/preferences' },
    ]);
  });

  it('drops the cached answer', async () => {
    const { client, sentRequests } = createFakeBackend({ timeZone: 'Asia/Tokyo' });

    await client.get('Europe/Berlin');
    await client.update({ timeZone: 'Asia/Tokyo' });
    await client.get('Europe/Berlin');

    assert.deepStrictEqual(
      sentRequests.map(({ method }) => method),
      [HttpMethod.Get, HttpMethod.Put, HttpMethod.Get],
    );
  });

  it('never sends an unknown zone', async () => {
    const { client, sentRequests } = createFakeBackend({ timeZone: 'UTC' });

    const updateResult = await client.update({ timeZone: 'Mars/Olympus' });

    assert.deepStrictEqual(
      updateResult,
      fail({
        issues: { timeZone: 'Choose a known time zone.' },
        kind: ApiFailureKind.Validation,
      }),
    );
    assert.deepStrictEqual(sentRequests, []);
  });
});
