import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { expensesClientModule } from '../../modules/expenses/api/expenses-client';
import { notesClientModule } from '../../modules/notes/api/notes-client';
import { tasksClientModule } from '../../modules/tasks/api/tasks-client';
import type { BackendClient, BackendGetParams, BackendResult } from '../backend-client/types';
import { fail } from '../result/result';
import { ApiFailureKind, CacheKey } from './types';
import type { HttpQuery } from './types';

interface SentRead {
  readonly cacheKey?: CacheKey;
  readonly query?: HttpQuery;
}

/** A backend client that only records the reads it was asked for. */
const createRecordingClient = (sentReads: SentRead[]): BackendClient => {
  // Lists never write, so every other method stays a plain failure.
  const refuse = async (): BackendResult<never> => fail({ kind: ApiFailureKind.Network });

  return {
    delete: refuse,
    // Records the read, then fails, because no answer is needed.
    get: async <Value>({ cacheKey, query }: BackendGetParams<Value>): BackendResult<Value> => {
      sentReads.push({ cacheKey, query });
      return fail({ kind: ApiFailureKind.Network });
    },
    post: refuse,
    put: refuse,
  };
};

// Protects the wire contract: the cursor travels in the query of a cached read.
test('every list sends its cursor and keeps its cache key', async () => {
  const sentReads: SentRead[] = [];
  const client = createRecordingClient(sentReads);
  const params = { cursor: 'next', query: { viewId: 'view-1' } };

  await tasksClientModule.create(client).list(params);
  await notesClientModule.create(client).list(params);
  await expensesClientModule.create(client).list(params);

  assert.deepEqual(
    sentReads.map((read) => [read.cacheKey, read.query?.cursor, read.query?.viewId]),
    [
      [CacheKey.Tasks, 'next', 'view-1'],
      [CacheKey.Notes, 'next', 'view-1'],
      [CacheKey.Expenses, 'next', 'view-1'],
    ],
  );
});
