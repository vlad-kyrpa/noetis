import { strict as assert } from 'node:assert';
import { after, before, describe, it } from 'node:test';
import { userPreferences } from '../../database/schema';
import {
  createApiTestContext,
  type ApiTestContext,
  type ApiTestResponse,
} from '../api-test-context';
import { createApiFixture, seedApiFixture, seedOtherUser } from '../fixtures';

const PREFERENCES_PATH = '/api/preferences';
const SEEDED_AT = new Date('2026-01-02T03:04:05.000Z');

/** Holds the one expensive Worker/D1 harness shared by this module's sequential API cases. */
const testState: { context: ApiTestContext | null } = { context: null };

/** Returns the started module harness or reports an invalid test lifecycle. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Preferences test context was not started');
  }
  return testState.context;
};

/** Sends the write request a client would send. */
const putPreferences = (body: unknown): Promise<ApiTestResponse> =>
  getContext().fetch(PREFERENCES_PATH, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

/** Reads every stored row in a stable order, without timestamps. */
const readStoredRows = async (): Promise<readonly { userId: string; settings: string }[]> => {
  const rows = await getContext()
    .database.select({ userId: userPreferences.userId, settings: userPreferences.settings })
    .from(userPreferences);
  return [...rows].sort((left, right) => left.userId.localeCompare(right.userId));
};

/** Seeds one stored settings document for the default test account. */
const seedSettings = (settings: string): Promise<void> =>
  seedApiFixture({
    database: getContext().database,
    fixture: createApiFixture({
      tags: [],
      notes: [],
      tasks: [],
      expenses: [],
      noteTags: [],
      noteTasks: [],
      taskNotes: [],
      taskTags: [],
      userPreferences: [{ userId: 'e2e-test-user', settings, updatedAt: SEEDED_AT }],
    }),
  });

before(async (): Promise<void> => {
  testState.context = await createApiTestContext();
});

after(async (): Promise<void> => {
  if (testState.context !== null) {
    await testState.context.close();
  }
});

describe('GET /api/preferences', () => {
  it('rejects a request without an access token and creates nothing', async (test) => {
    test.after(() => getContext().reset());

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=UTC`, {
      authenticated: false,
    });

    assert.equal(response.status, 401);
    assert.deepStrictEqual(await readStoredRows(), []);
  });

  it('creates the preferences from the browser zone on the first fetch', async (test) => {
    test.after(() => getContext().reset());

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=Europe/Berlin`);

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), {
      ok: true,
      value: { timeZone: 'Europe/Berlin' },
    });
    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-test-user', settings: '{"timeZone":"Europe/Berlin"}' },
    ]);
  });

  it('returns the stored zone on later fetches whatever the query says', async (test) => {
    test.after(() => getContext().reset());
    await getContext().fetch(`${PREFERENCES_PATH}?timeZone=Europe/Berlin`);

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=Asia/Tokyo`);

    assert.deepStrictEqual(await response.json(), {
      ok: true,
      value: { timeZone: 'Europe/Berlin' },
    });
  });

  it('starts in UTC when the browser zone is unknown', async (test) => {
    test.after(() => getContext().reset());

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=Mars/Olympus`);

    assert.deepStrictEqual(await response.json(), { ok: true, value: { timeZone: 'UTC' } });
  });

  it('starts in UTC when no browser zone is sent', async (test) => {
    test.after(() => getContext().reset());

    const response = await getContext().fetch(PREFERENCES_PATH);

    assert.deepStrictEqual(await response.json(), { ok: true, value: { timeZone: 'UTC' } });
  });

  it('gives parallel first fetches the same single row', async (test) => {
    test.after(() => getContext().reset());

    const responses = await Promise.all(
      ['Europe/Berlin', 'Asia/Tokyo'].map((timeZone) =>
        getContext().fetch(`${PREFERENCES_PATH}?timeZone=${timeZone}`),
      ),
    );
    const [first, second] = await Promise.all(responses.map((response) => response.json()));

    assert.deepStrictEqual(first, second);
    assert.equal((await readStoredRows()).length, 1);
  });

  it("does not return or change another user's preferences", async (test) => {
    test.after(() => getContext().reset());
    await seedOtherUser(getContext().database);
    await getContext().database.insert(userPreferences).values({
      userId: 'e2e-other-user',
      settings: '{"timeZone":"Asia/Tokyo"}',
      updatedAt: SEEDED_AT,
    });

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=Europe/Berlin`);

    assert.deepStrictEqual(await response.json(), {
      ok: true,
      value: { timeZone: 'Europe/Berlin' },
    });
    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-other-user', settings: '{"timeZone":"Asia/Tokyo"}' },
      { userId: 'e2e-test-user', settings: '{"timeZone":"Europe/Berlin"}' },
    ]);
  });

  it('reports corrupt stored settings and leaves them untouched', async (test) => {
    test.after(() => getContext().reset());
    await seedSettings('not json');

    const response = await getContext().fetch(`${PREFERENCES_PATH}?timeZone=UTC`);

    assert.equal(response.status, 500);
    assert.deepStrictEqual(await response.json(), {
      ok: false,
      error: 'Stored preferences are invalid',
    });
    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-test-user', settings: 'not json' },
    ]);
  });
});

describe('PUT /api/preferences', () => {
  it('rejects a request without an access token and stores nothing', async (test) => {
    test.after(() => getContext().reset());

    const response = await getContext().fetch(PREFERENCES_PATH, {
      method: 'PUT',
      authenticated: false,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ timeZone: 'UTC' }),
    });

    assert.equal(response.status, 401);
    assert.deepStrictEqual(await readStoredRows(), []);
  });

  it('replaces the stored zone', async (test) => {
    test.after(() => getContext().reset());
    await seedSettings('{"timeZone":"UTC"}');

    const response = await putPreferences({ timeZone: 'Asia/Tokyo' });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), { ok: true, value: { timeZone: 'Asia/Tokyo' } });
    assert.deepStrictEqual(await (await getContext().fetch(PREFERENCES_PATH)).json(), {
      ok: true,
      value: { timeZone: 'Asia/Tokyo' },
    });
  });

  it('creates the preferences when none exist yet', async (test) => {
    test.after(() => getContext().reset());

    const response = await putPreferences({ timeZone: 'Asia/Tokyo' });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-test-user', settings: '{"timeZone":"Asia/Tokyo"}' },
    ]);
  });

  it('repairs corrupt stored settings', async (test) => {
    test.after(() => getContext().reset());
    await seedSettings('not json');

    const response = await putPreferences({ timeZone: 'Asia/Tokyo' });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-test-user', settings: '{"timeZone":"Asia/Tokyo"}' },
    ]);
  });

  it("changes only the caller's preferences", async (test) => {
    test.after(() => getContext().reset());
    await seedOtherUser(getContext().database);
    await getContext()
      .database.insert(userPreferences)
      .values({ userId: 'e2e-other-user', settings: '{"timeZone":"UTC"}', updatedAt: SEEDED_AT });

    await putPreferences({ timeZone: 'Asia/Tokyo' });

    assert.deepStrictEqual(await readStoredRows(), [
      { userId: 'e2e-other-user', settings: '{"timeZone":"UTC"}' },
      { userId: 'e2e-test-user', settings: '{"timeZone":"Asia/Tokyo"}' },
    ]);
  });

  const invalidBodies = new Map<string, unknown>([
    ['an unknown zone', { timeZone: 'Mars/Olympus' }],
    ['a missing zone', {}],
    ['a zone that is not text', { timeZone: 1 }],
  ]);

  for (const [description, body] of invalidBodies) {
    it(`rejects ${description} and keeps the stored zone`, async (test) => {
      test.after(() => getContext().reset());
      await seedSettings('{"timeZone":"UTC"}');

      const response = await putPreferences(body);

      assert.equal(response.status, 400);
      assert.deepStrictEqual(await readStoredRows(), [
        { userId: 'e2e-test-user', settings: '{"timeZone":"UTC"}' },
      ]);
    });
  }
});
