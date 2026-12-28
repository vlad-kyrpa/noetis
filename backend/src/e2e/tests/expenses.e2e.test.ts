import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import {
  createApiTestContext,
  type ApiTestContext,
  type ApiTestResponse,
} from '../api-test-context';
import { createApiFixture, seedApiFixture, seedOtherUser } from '../fixtures';

/** Holds the one expensive Worker/D1 harness shared by this module's sequential API cases. */
const testState: { context: ApiTestContext | null } = { context: null };

/** Returns the started module harness or fails clearly if test lifecycle hooks are misconfigured. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Expenses test context was not started');
  }
  return testState.context;
};

/** Starts and migrates the Worker once before this module's tests run. */
before(async (): Promise<void> => {
  testState.context = await createApiTestContext();
});

/** Stops the shared Worker only after every module test has completed. */
after(async (): Promise<void> => {
  if (testState.context !== null) {
    await testState.context.close();
  }
});

/** Builds one record at a fixed instant for the filter fixture. */
const filterExpense = (params: {
  readonly id: string;
  readonly amount: number;
  readonly description: string;
  readonly createdAt: string;
  readonly userId?: string;
}): {
  readonly id: string;
  readonly userId: string;
  readonly amount: number;
  readonly description: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
} => ({
  id: params.id,
  userId: params.userId ?? 'e2e-test-user',
  amount: params.amount,
  description: params.description,
  createdAt: new Date(params.createdAt),
  updatedAt: new Date(params.createdAt),
});

/**
 * Seeds records across November 2026 tagged `food` / `work`, a `Food` expense view, a task view
 * with the same tag and a foreign record, so every filter has something to exclude.
 */
const seedExpenseFixture = async (context: ApiTestContext): Promise<void> => {
  await seedOtherUser(context.database);
  const createdAt = new Date('2026-11-01T00:00:00.000Z');
  await seedApiFixture({
    database: context.database,
    fixture: createApiFixture({
      tags: [
        { id: 'tag-food', userId: 'e2e-test-user', label: 'food', createdAt },
        { id: 'tag-work', userId: 'e2e-test-user', label: 'work', createdAt },
      ],
      notes: [],
      tasks: [],
      taskTags: [],
      noteTags: [],
      noteTasks: [],
      taskLinks: [],
      taskNotes: [],
      expenses: [
        filterExpense({
          id: 'expense-lunch',
          amount: -1250,
          description: 'Team lunch',
          createdAt: '2026-11-02T12:00:00.000Z',
        }),
        filterExpense({
          id: 'expense-salary',
          amount: 300000,
          description: 'Salary',
          createdAt: '2026-11-05T09:00:00.000Z',
        }),
        filterExpense({
          id: 'expense-groceries',
          amount: -4000,
          description: 'Groceries',
          createdAt: '2026-11-20T18:00:00.000Z',
        }),
        filterExpense({
          id: 'expense-foreign',
          amount: -999,
          description: 'Lunch',
          createdAt: '2026-11-02T12:00:00.000Z',
          userId: 'e2e-other-user',
        }),
      ],
      views: [
        {
          id: 'view-food',
          userId: 'e2e-test-user',
          type: 'expense',
          title: 'Food',
          createdAt,
          updatedAt: createdAt,
        },
        {
          id: 'view-task-food',
          userId: 'e2e-test-user',
          type: 'task',
          title: 'Food',
          createdAt,
          updatedAt: createdAt,
        },
      ],
      viewTags: [
        { viewId: 'view-food', tagId: 'tag-food' },
        { viewId: 'view-task-food', tagId: 'tag-food' },
      ],
      expenseTags: [
        { expenseId: 'expense-lunch', tagId: 'tag-food' },
        { expenseId: 'expense-lunch', tagId: 'tag-work' },
        { expenseId: 'expense-salary', tagId: 'tag-work' },
        { expenseId: 'expense-groceries', tagId: 'tag-food' },
      ],
    }),
  });
};

/** Seeds the fixture, runs one check, and always restores an empty database. */
const withExpenseFixture = async (
  check: (context: ApiTestContext) => Promise<void>,
): Promise<void> => {
  const context = getContext();
  try {
    await seedExpenseFixture(context);
    await check(context);
  } finally {
    await context.reset();
  }
};

/** Requests the record list and returns the matched ids sorted for order-independent checks. */
const listExpenseIds = async (params: {
  readonly context: ApiTestContext;
  readonly query: string;
}): Promise<readonly string[]> => {
  const response = await params.context.fetch(`/api/expenses?${params.query}`);
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    readonly value: { readonly records: readonly { readonly id: string }[] };
  };
  return payload.value.records.map((expense) => expense.id).sort();
};

/** Requests the totals of one filter set. */
const fetchSummary = async (params: {
  readonly context: ApiTestContext;
  readonly query: string;
}): Promise<unknown> => {
  const response = await params.context.fetch(`/api/expenses/summary?${params.query}`);
  assert.equal(response.status, 200);
  return ((await response.json()) as { readonly value: unknown }).value;
};

/** Sends one JSON write and returns the response. */
const sendJson = (params: {
  readonly context: ApiTestContext;
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}): Promise<ApiTestResponse> =>
  params.context.fetch(params.path, {
    method: params.method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params.body),
  });

/** Groups the record list and its filters. */
test('GET /api/expenses', async (suite) => {
  await suite.test('rejects requests without an access token', async () => {
    assert.equal((await getContext().fetch('/api/expenses', { authenticated: false })).status, 401);
  });

  await suite.test('returns only owned records, newest first, with their tags', async () => {
    await withExpenseFixture(async (context) => {
      const response = await context.fetch('/api/expenses');
      const payload = (await response.json()) as {
        readonly value: {
          readonly records: readonly { readonly id: string; readonly tags: readonly string[] }[];
        };
      };
      assert.deepEqual(
        payload.value.records.map((expense) => expense.id),
        ['expense-groceries', 'expense-salary', 'expense-lunch'],
      );
      assert.deepEqual(
        [
          ...(payload.value.records.find((expense) => expense.id === 'expense-lunch')?.tags ?? []),
        ].sort(),
        ['food', 'work'],
      );
    });
  });

  await suite.test('keeps both inclusive date bounds', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(
        await listExpenseIds({
          context,
          query: 'from=2026-11-02T12:00:00.000Z&to=2026-11-05T09:00:00.000Z',
        }),
        ['expense-lunch', 'expense-salary'],
      );
    });
  });

  await suite.test('rejects a range that ends before it starts', async () => {
    const response = await getContext().fetch(
      '/api/expenses?from=2026-11-05T00:00:00.000Z&to=2026-11-01T00:00:00.000Z',
    );
    assert.equal(response.status, 400);
  });

  await suite.test('requires every requested tag', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await listExpenseIds({ context, query: 'tags=food,work' }), [
        'expense-lunch',
      ]);
    });
  });

  await suite.test('matches every tag of an expense view only', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await listExpenseIds({ context, query: 'viewId=view-food' }), [
        'expense-groceries',
        'expense-lunch',
      ]);
      assert.deepEqual(await listExpenseIds({ context, query: 'viewId=view-task-food' }), []);
      assert.deepEqual(await listExpenseIds({ context, query: 'viewId=view-missing' }), []);
    });
  });

  await suite.test('matches description fragments without regard to letter case', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await listExpenseIds({ context, query: 'text=LUNCH' }), ['expense-lunch']);
    });
  });
});

/** Groups the totals endpoint. */
test('GET /api/expenses/summary', async (suite) => {
  await suite.test('totals every owned record without filters', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await fetchSummary({ context, query: '' }), {
        balance: 294750,
        count: 3,
        gained: 300000,
        spent: 5250,
      });
    });
  });

  await suite.test('totals only the records the filters match', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await fetchSummary({ context, query: 'viewId=view-food' }), {
        balance: -5250,
        count: 2,
        gained: 0,
        spent: 5250,
      });
    });
  });

  await suite.test('returns zero totals when nothing can match', async () => {
    await withExpenseFixture(async (context) => {
      assert.deepEqual(await fetchSummary({ context, query: 'tags=missing' }), {
        balance: 0,
        count: 0,
        gained: 0,
        spent: 0,
      });
    });
  });
});

/** Groups single-record lookup. */
test('GET /api/expenses/:id', async (suite) => {
  await suite.test('returns an owned record', async () => {
    await withExpenseFixture(async (context) => {
      const response = await context.fetch('/api/expenses/expense-salary');
      const payload = (await response.json()) as { readonly value: { readonly amount: number } };
      assert.equal(response.status, 200);
      assert.equal(payload.value.amount, 300000);
    });
  });

  await suite.test("returns not found for another user's record", async () => {
    await withExpenseFixture(async (context) => {
      const response = await context.fetch('/api/expenses/expense-foreign');
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { ok: false, error: 'Expense not found' });
    });
  });
});

/** Groups record creation. */
test('POST /api/expenses', async (suite) => {
  await suite.test('creates a record with new and existing tags', async () => {
    await withExpenseFixture(async (context) => {
      const response = await sendJson({
        context,
        method: 'POST',
        path: '/api/expenses',
        body: { amount: -890, description: '  Coffee  ', tags: ['Food', 'cafe'] },
      });
      const payload = (await response.json()) as {
        readonly value: {
          readonly amount: number;
          readonly description: string;
          readonly tags: readonly string[];
        };
      };
      assert.equal(response.status, 201);
      assert.equal(payload.value.amount, -890);
      assert.equal(payload.value.description, 'Coffee');
      assert.deepEqual([...payload.value.tags].sort(), ['cafe', 'food']);
    });
  });

  await suite.test('rejects zero and fractional amounts', async () => {
    const context = getContext();
    const zero = await sendJson({
      context,
      method: 'POST',
      path: '/api/expenses',
      body: { amount: 0, description: null, tags: [] },
    });
    const fractional = await sendJson({
      context,
      method: 'POST',
      path: '/api/expenses',
      body: { amount: 12.5, description: null, tags: [] },
    });
    assert.equal(zero.status, 400);
    assert.equal(fractional.status, 400);
  });
});

/** Groups record replacement. */
test('PUT /api/expenses/:id', async (suite) => {
  await suite.test('replaces amount, description and tags', async () => {
    await withExpenseFixture(async (context) => {
      const response = await sendJson({
        context,
        method: 'PUT',
        path: '/api/expenses/expense-lunch',
        body: { amount: -1500, description: 'Team lunch + tip', tags: ['food'] },
      });
      const payload = (await response.json()) as {
        readonly value: { readonly amount: number; readonly tags: readonly string[] };
      };
      assert.equal(response.status, 200);
      assert.equal(payload.value.amount, -1500);
      assert.deepEqual(payload.value.tags, ['food']);
    });
  });

  await suite.test("returns not found for another user's record", async () => {
    await withExpenseFixture(async (context) => {
      const response = await sendJson({
        context,
        method: 'PUT',
        path: '/api/expenses/expense-foreign',
        body: { amount: -1, description: null, tags: [] },
      });
      assert.equal(response.status, 404);
    });
  });
});

/** Groups record deletion. */
test('DELETE /api/expenses', async (suite) => {
  await suite.test('removes the selected records', async () => {
    await withExpenseFixture(async (context) => {
      const response = await sendJson({
        context,
        method: 'DELETE',
        path: '/api/expenses',
        body: { ids: ['expense-lunch'] },
      });
      assert.equal(response.status, 200);
      assert.deepEqual(await listExpenseIds({ context, query: '' }), [
        'expense-groceries',
        'expense-salary',
      ]);
    });
  });
});
