import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { ApiFailureKind, CacheKey, HttpMethod } from '../../../common/api/types';
import type { HttpBodyValidator, HttpQuery } from '../../../common/api/types';
import type { BackendClient, BackendResult } from '../../../common/backend-client/types';
import { fail, ok } from '../../../common/result/result';
import { createCalendarEvent } from '../views/event-fixtures';
import { EventFrequency, EventScope } from '../types';
import type { EventInput, EventsClient } from '../types';
import { eventsClientModule } from './events-client';

/** What the fake backend saw of one request. */
interface SentCall {
  readonly body?: unknown;
  readonly cacheKey?: CacheKey;
  readonly clearCacheKeys?: readonly CacheKey[];
  readonly method: HttpMethod;
  readonly path: string;
  readonly query?: HttpQuery;
}

/** A read the fake backend answers. */
interface AnswerReadParams<Value> {
  readonly call: SentCall;
  readonly decode: (value: unknown) => Value | undefined;
}

/** A write the fake backend answers. */
interface AnswerCallParams<Body, Value> {
  readonly call: SentCall & { readonly body: Body };
  readonly decode: (value: unknown) => Value | undefined;
  readonly validator: HttpBodyValidator<Body>;
}

const EARLIEST_REPEAT_START = new Date('2016-01-01T00:00:00.000Z');
const INPUT: EventInput = {
  description: null,
  endsAt: '2026-11-04T10:00:00.000Z',
  repeat: { frequency: EventFrequency.Weekly, until: null },
  startsAt: '2026-11-04T09:00:00.000Z',
  tags: ['work'],
  title: 'Standup',
};
const SAVED = { startsAt: INPUT.startsAt };
const EVENT = createCalendarEvent({ repeat: INPUT.repeat });
const CHANGED_KEYS = [CacheKey.Events];

// A backend client that validates and decodes like the real one and records what was sent.
const createFakeBackend = (
  reply: unknown,
): { readonly client: BackendClient; readonly sentCalls: readonly SentCall[] } => {
  const sentCalls: SentCall[] = [];

  // Records a read and decodes the configured reply.
  const answerRead = async <Value>({
    call,
    decode,
  }: AnswerReadParams<Value>): BackendResult<Value> => {
    sentCalls.push(call);
    const decoded = decode(reply);

    return decoded === undefined ? fail({ kind: ApiFailureKind.Decode }) : ok(decoded);
  };

  // Applies the body validator before a write is recorded.
  const answerWrite = async <Body, Value>({
    call,
    decode,
    validator,
  }: AnswerCallParams<Body, Value>): BackendResult<Value> => {
    const issues = validator(call.body);

    return Object.keys(issues).length > 0
      ? fail({ issues, kind: ApiFailureKind.Validation })
      : answerRead({ call, decode });
  };

  return {
    client: {
      delete: async (params) => {
        assert.ok('body' in params);
        const { body, clearCacheKeys, decode, path, validator } = params;
        const call = { body, clearCacheKeys, method: HttpMethod.Delete, path };

        return answerWrite({ call, decode, validator });
      },
      get: async ({ cacheKey, decode, path, query }) =>
        answerRead({ call: { cacheKey, method: HttpMethod.Get, path, query }, decode }),
      post: async ({ body, clearCacheKeys, decode, path, validator }) => {
        const call = { body, clearCacheKeys, method: HttpMethod.Post, path };

        return answerWrite({ call, decode, validator });
      },
      put: async ({ body, clearCacheKeys, decode, path, validator }) => {
        const call = { body, clearCacheKeys, method: HttpMethod.Put, path };

        return answerWrite({ call, decode, validator });
      },
    },
    sentCalls,
  };
};

/** The client under test and what it sent. */
interface RecordingEventsClient {
  readonly eventsClient: EventsClient;
  readonly sentCalls: readonly SentCall[];
}

// The client under test with the calls it sends.
const createEventsClient = (reply: unknown): RecordingEventsClient => {
  const { client, sentCalls } = createFakeBackend(reply);

  return { eventsClient: eventsClientModule.create(client), sentCalls };
};

/** Protects the wire contract of the events API and which cached lists a change drops. */
describe('when calling the events API', () => {
  const query = { from: '2026-11-01T22:00:00.000Z', tags: [], to: '2026-11-08T22:00:00.000Z' };

  it('lists a range with its tags joined by commas', async () => {
    const { eventsClient, sentCalls } = createEventsClient([EVENT]);
    const listResult = await eventsClient.list({ ...query, tags: ['work', 'home'] });

    assert.deepEqual(listResult, ok([EVENT]));
    assert.deepEqual(sentCalls, [
      {
        cacheKey: CacheKey.Events,
        method: HttpMethod.Get,
        path: '',
        query: { from: query.from, tags: 'work,home', to: query.to },
      },
    ]);
  });

  it('sends no tags parameter without a filter', async () => {
    const { eventsClient, sentCalls } = createEventsClient([]);
    await eventsClient.list(query);

    assert.equal(sentCalls[0]?.query?.tags, undefined);
  });

  it('reads one event by its encoded id', async () => {
    const { eventsClient, sentCalls } = createEventsClient(EVENT);
    const getResult = await eventsClient.get('event/1');

    assert.deepEqual(getResult, ok(EVENT));
    assert.deepEqual(sentCalls, [
      { cacheKey: CacheKey.Events, method: HttpMethod.Get, path: 'event%2F1', query: undefined },
    ]);
  });

  it('creates an event and drops the cached events', async () => {
    const { eventsClient, sentCalls } = createEventsClient(SAVED);
    const createResult = await eventsClient.create({
      earliestRepeatStart: EARLIEST_REPEAT_START,
      input: INPUT,
    });

    assert.deepEqual(createResult, ok(SAVED));
    assert.deepEqual(sentCalls, [
      { body: INPUT, clearCacheKeys: CHANGED_KEYS, method: HttpMethod.Post, path: '' },
    ]);
  });

  it('updates an event with its scope and drops the cached events', async () => {
    const { eventsClient, sentCalls } = createEventsClient(SAVED);
    const update = { event: INPUT, scope: EventScope.ThisAndLater } as const;
    const updateResult = await eventsClient.update({
      earliestRepeatStart: EARLIEST_REPEAT_START,
      id: 'event-1',
      update,
    });

    assert.deepEqual(updateResult, ok(SAVED));
    assert.deepEqual(sentCalls, [
      { body: update, clearCacheKeys: CHANGED_KEYS, method: HttpMethod.Put, path: 'event-1' },
    ]);
  });

  it('removes an event with its scope and drops the cached events', async () => {
    const { eventsClient, sentCalls } = createEventsClient({ id: 'event-1' });
    const removeResult = await eventsClient.remove({ id: 'event-1', scope: EventScope.One });

    assert.deepEqual(removeResult, ok({ id: 'event-1' }));
    assert.deepEqual(sentCalls, [
      {
        body: { scope: EventScope.One },
        clearCacheKeys: CHANGED_KEYS,
        method: HttpMethod.Delete,
        path: 'event-1',
      },
    ]);
  });

  it('never sends a refused event', async () => {
    const { eventsClient, sentCalls } = createEventsClient(SAVED);
    const params = { earliestRepeatStart: EARLIEST_REPEAT_START };
    const input = { ...INPUT, title: '' };
    const createResult = await eventsClient.create({ ...params, input });
    const updateResult = await eventsClient.update({
      ...params,
      id: 'event-1',
      update: { event: input, scope: EventScope.ThisAndLater },
    });

    assert.deepEqual([createResult.ok, updateResult.ok, sentCalls.length], [false, false, 0]);
  });
});
