import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ApiFailureKind, HttpMethod } from '../../../common/api/types';
import type { ApiFailure, CacheKey, HttpBodyValidator } from '../../../common/api/types';
import type { BackendClient, BackendResult } from '../../../common/backend-client/types';
import { VIEW_CHANGE_CACHE_KEYS } from '../../../common/http-cache/cache-key-groups';
import { fail, ok } from '../../../common/result/result';
import { DeleteViewFailureKind, SaveViewFailureKind, ViewType } from '../types';
import type { ViewInput } from '../types';
import { viewsClientModule } from './views-client';

interface SentCall {
  readonly body: unknown;
  readonly clearCacheKeys?: readonly CacheKey[];
  readonly method: HttpMethod;
  readonly path: string;
}

interface AnswerCallParams<Body, Value> {
  readonly body: Body;
  readonly clearCacheKeys?: readonly CacheKey[];
  readonly decode: (value: unknown) => Value | undefined;
  readonly method: HttpMethod;
  readonly path: string;
  readonly validator: HttpBodyValidator<Body>;
}

// What the fake backend replies with: a response body value or an API failure.
type FakeReply =
  { readonly failure: ApiFailure } | { readonly failure?: undefined; readonly value: unknown };

const INPUT: ViewInput = { tags: ['work'], title: 'Work', type: ViewType.Task };
const VIEW = { id: 'view-1', ...INPUT };

// A backend client that validates and decodes like the real one and records what was sent.
const createFakeBackend = (
  reply: FakeReply,
): { readonly client: BackendClient; readonly sentCalls: readonly SentCall[] } => {
  const sentCalls: SentCall[] = [];

  // Applies the body validator, records the call, then answers with the configured reply.
  const answerCall = async <Body, Value>({
    body,
    clearCacheKeys,
    decode,
    method,
    path,
    validator,
  }: AnswerCallParams<Body, Value>): BackendResult<Value> => {
    const issues = validator(body);

    if (Object.keys(issues).length > 0) {
      return fail({ issues, kind: ApiFailureKind.Validation });
    }

    sentCalls.push({ body, clearCacheKeys, method, path });

    if (reply.failure !== undefined) {
      return fail(reply.failure);
    }

    const decoded = decode(reply.value);

    return decoded === undefined ? fail({ kind: ApiFailureKind.Decode }) : ok(decoded);
  };

  // Endpoints these tests never call.
  const rejectCall = async (): Promise<never> => {
    throw new Error('Unexpected call.');
  };

  return {
    client: {
      // Views are only ever deleted with a body of ids.
      delete: async (params) =>
        'body' in params ? answerCall({ ...params, method: HttpMethod.Delete }) : rejectCall(),
      get: rejectCall,
      post: rejectCall,
      // Answers an update like any other write.
      put: (params) => answerCall({ ...params, method: HttpMethod.Put }),
    },
    sentCalls,
  };
};

/** Protects the wire contract of editing, and the lists filtered by the edited view. */
test('update puts the input to the view path and returns the saved view', async () => {
  const { client, sentCalls } = createFakeBackend({ value: VIEW });
  const updateResult = await viewsClientModule
    .create(client)
    .update({ id: 'view/1', input: INPUT });

  assert.deepEqual(updateResult, ok(VIEW));
  assert.deepEqual(sentCalls, [
    {
      body: INPUT,
      clearCacheKeys: VIEW_CHANGE_CACHE_KEYS,
      method: HttpMethod.Put,
      path: 'view%2F1',
    },
  ]);
});

/** Protects the title-field and missing-view feedback, which rely on typed failures. */
test('update types duplicate titles and unknown views', async () => {
  // Reports how an update answered with this status is typed.
  const toKind = async (status: number): Promise<SaveViewFailureKind | null> => {
    const { client } = createFakeBackend({
      failure: { kind: ApiFailureKind.Http, message: 'No.', status },
    });
    const updateResult = await viewsClientModule
      .create(client)
      .update({ id: VIEW.id, input: INPUT });

    return updateResult.ok ? null : updateResult.error.kind;
  };

  assert.equal(await toKind(409), SaveViewFailureKind.DuplicateTitle);
  assert.equal(await toKind(404), SaveViewFailureKind.Missing);
});

/** Protects the backend from a view it would reject. */
test('update never sends an invalid view', async () => {
  const { client, sentCalls } = createFakeBackend({ value: VIEW });
  const updateResult = await viewsClientModule
    .create(client)
    .update({ id: VIEW.id, input: { ...INPUT, title: ' ' } });

  assert.equal(updateResult.ok, false);
  assert.equal(sentCalls.length, 0);
});

/** Protects the wire contract of deleting, and the lists filtered by the deleted view. */
test('remove deletes by ids and returns them', async () => {
  const { client, sentCalls } = createFakeBackend({ value: { ids: [VIEW.id] } });
  const removeResult = await viewsClientModule.create(client).remove([VIEW.id]);

  assert.deepEqual(removeResult, ok([VIEW.id]));
  assert.deepEqual(sentCalls, [
    {
      body: { ids: [VIEW.id] },
      clearCacheKeys: VIEW_CHANGE_CACHE_KEYS,
      method: HttpMethod.Delete,
      path: '',
    },
  ]);
});

/** Protects against an empty delete and keeps failures typed for the confirmation. */
test('remove types refused and failed deletes', async () => {
  const { client, sentCalls } = createFakeBackend({ failure: { kind: ApiFailureKind.Network } });
  const viewsClient = viewsClientModule.create(client);
  const emptyResult = await viewsClient.remove([]);

  assert.equal(emptyResult.ok ? null : emptyResult.error.kind, DeleteViewFailureKind.Invalid);
  assert.equal(sentCalls.length, 0);

  const offlineResult = await viewsClient.remove([VIEW.id]);

  assert.equal(offlineResult.ok ? null : offlineResult.error.kind, DeleteViewFailureKind.Network);
});
