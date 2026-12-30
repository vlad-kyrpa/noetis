import { strict as assert } from 'node:assert';
import { after, afterEach, before, describe, it } from 'node:test';
import { eq } from 'drizzle-orm';
import { eventTags, eventTemplates, events, tags } from '../../database/schema';
import { EventScope } from '../../modules/events/types';
import { createApiTestContext, type ApiTestContext } from '../api-test-context';
import { seedOtherUser } from '../fixtures';

/** The event fields the tests compare; instants stay in their wire form. */
interface EventBody {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly description: string | null;
  readonly tags: readonly string[];
  readonly startsAt: string;
  readonly endsAt: string;
  readonly repeat: { readonly frequency: string; readonly until: string | null } | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A request sent to the events API, with an optional JSON body. */
interface SendEventRequestParams {
  readonly method: string;
  readonly path: string;
  readonly body?: unknown;
}

/** The status and decoded envelope of one answer. */
interface SentResponse {
  readonly status: number;
  readonly body: unknown;
}

const testState: { context: ApiTestContext | null } = { context: null };
/** Returns the started module harness or reports an invalid test lifecycle. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Events test context was not started');
  }
  return testState.context;
};
before(async (): Promise<void> => {
  testState.context = await createApiTestContext();
});
after(async (): Promise<void> => {
  if (testState.context !== null) {
    await testState.context.close();
  }
});

/** Sends one request and decodes its envelope. */
const sendEventRequest = async ({
  method,
  path,
  body,
}: SendEventRequestParams): Promise<SentResponse> => {
  const response = await getContext().fetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
};

/** Builds a valid event body around the values a case cares about. */
const createEventBody = (
  overrides: Readonly<Record<string, unknown>> = {},
): Readonly<Record<string, unknown>> => ({
  title: 'Standup',
  description: 'Daily sync',
  tags: ['work'],
  startsAt: '2026-03-02T09:00:00.000Z',
  endsAt: '2026-03-02T09:30:00.000Z',
  repeat: null,
  ...overrides,
});

/** Creates an event through the API and requires it to succeed. */
const createEvent = async (overrides: Readonly<Record<string, unknown>> = {}): Promise<void> => {
  const { status } = await sendEventRequest({
    method: 'POST',
    path: '/api/events',
    body: createEventBody(overrides),
  });
  assert.equal(status, 201);
};

/** The range and tags of one list request. */
interface ListEventsParams {
  readonly from: string;
  readonly to: string;
  readonly tags?: string;
}

/** Opens a range through the API and requires it to succeed. */
const listEvents = async (params: ListEventsParams): Promise<readonly EventBody[]> => {
  const query = new URLSearchParams({ ...params });
  const { status, body } = await sendEventRequest({ method: 'GET', path: `/api/events?${query}` });
  assert.equal(status, 200);
  return (body as { readonly value: readonly EventBody[] }).value;
};

const FIRST_WEEK = { from: '2026-03-02T00:00:00.000Z', to: '2026-03-09T00:00:00.000Z' };

/** Lists the day of month and title of each event, which is what series rules change. */
const describeDays = (listed: readonly EventBody[]): readonly string[] =>
  listed.map((event) => `${event.startsAt.slice(8, 16)} ${event.title}`);

/** Returns the listed event of one day of March 2026. */
const findEventOn = (listed: readonly EventBody[], day: string): EventBody => {
  const found = listed.find((event) => event.startsAt.startsWith(`2026-03-${day}`));
  assert.ok(found, `no event on ${day}`);
  return found;
};

/** Creates a daily series and returns the days of its first week. */
const createDailySeries = async (): Promise<readonly EventBody[]> => {
  await createEvent({ repeat: { frequency: 'daily', until: null } });
  return listEvents(FIRST_WEEK);
};

/** Reads everything stored about events, to prove a refused request changed nothing. */
const readStoredEvents = async (): Promise<unknown> => {
  const { database } = getContext();
  return {
    templates: await database.select().from(eventTemplates).orderBy(eventTemplates.id),
    events: await database.select().from(events).orderBy(events.id),
    eventTags: await database.select().from(eventTags).orderBy(eventTags.eventId),
  };
};

/** A change of one day or of it and all later ones. */
const changeEvent = (params: {
  readonly id: string;
  readonly scope: EventScope;
  readonly overrides: Readonly<Record<string, unknown>>;
}): Promise<SentResponse> =>
  sendEventRequest({
    method: 'PUT',
    path: `/api/events/${params.id}`,
    body: { scope: params.scope, event: createEventBody(params.overrides) },
  });

/** Removes one day or it and all later ones. */
const removeEvent = (params: {
  readonly id: string;
  readonly scope: EventScope;
}): Promise<SentResponse> =>
  sendEventRequest({
    method: 'DELETE',
    path: `/api/events/${params.id}`,
    body: { scope: params.scope },
  });

describe('events API', () => {
  afterEach(async () => {
    await getContext().reset();
  });

  describe('when a daily series is opened', () => {
    it('creates its days with the tags and repeat rule of the series', async () => {
      const listed = await createDailySeries();

      assert.deepStrictEqual(
        listed.map((event) => event.startsAt),
        [2, 3, 4, 5, 6, 7, 8].map((day) => `2026-03-0${day}T09:00:00.000Z`),
      );
      const { id, createdAt, updatedAt, ...first } = findEventOn(listed, '02');
      assert.equal(typeof id, 'string');
      assert.equal(createdAt, updatedAt);
      assert.deepStrictEqual(first, {
        userId: 'e2e-test-user',
        title: 'Standup',
        description: 'Daily sync',
        tags: ['work'],
        startsAt: '2026-03-02T09:00:00.000Z',
        endsAt: '2026-03-02T09:30:00.000Z',
        repeat: { frequency: 'daily', until: null },
      });
    });

    it('creates no duplicates when opened again', async () => {
      const firstListing = await createDailySeries();

      const secondListing = await listEvents(FIRST_WEEK);

      assert.deepStrictEqual(secondListing, firstListing);
    });

    it('creates no duplicates when opened in parallel', async () => {
      await createEvent({ repeat: { frequency: 'daily', until: null } });

      const listings = await Promise.all([1, 2, 3, 4].map(() => listEvents(FIRST_WEEK)));

      assert.deepStrictEqual(
        listings.map((listed) => listed.length),
        [7, 7, 7, 7],
      );
      assert.equal((await getContext().database.select().from(events)).length, 7);
      assert.equal((await getContext().database.select().from(eventTags)).length, 7);
    });

    it('fills the days between two opened ranges', async () => {
      await createDailySeries();

      await listEvents({ from: '2026-03-16T00:00:00.000Z', to: '2026-03-17T00:00:00.000Z' });

      assert.equal((await getContext().database.select().from(events)).length, 15);
    });

    it('creates a day that began before the range and still overlaps it', async () => {
      await createEvent({
        startsAt: '2026-03-02T23:00:00.000Z',
        endsAt: '2026-03-03T01:00:00.000Z',
        repeat: { frequency: 'weekly', until: null },
      });

      const listed = await listEvents({
        from: '2026-03-10T00:00:00.000Z',
        to: '2026-03-11T00:00:00.000Z',
      });

      assert.deepStrictEqual(
        listed.map((event) => event.startsAt),
        ['2026-03-09T23:00:00.000Z'],
      );
    });

    it('creates nothing from the last instant of the repeat on', async () => {
      await createEvent({ repeat: { frequency: 'daily', until: '2026-03-04T09:00:00.000Z' } });

      const listed = await listEvents(FIRST_WEEK);

      assert.deepStrictEqual(describeDays(listed), ['02T09:00 Standup', '03T09:00 Standup']);
      assert.deepStrictEqual(listed[0]?.repeat, {
        frequency: 'daily',
        until: '2026-03-04T09:00:00.000Z',
      });
    });

    it('returns more than 100 events with their tags', async () => {
      await Promise.all(
        [1, 2, 3, 4].map((series) =>
          createEvent({
            title: `Series ${series}`,
            tags: [`tag-${series}`],
            repeat: { frequency: 'daily', until: null },
          }),
        ),
      );

      const listed = await listEvents({
        from: '2026-03-02T00:00:00.000Z',
        to: '2026-04-03T00:00:00.000Z',
      });

      assert.equal(listed.length, 128);
      assert.deepStrictEqual(
        listed.filter((event) => event.tags[0] !== event.title.replace('Series ', 'tag-')),
        [],
      );
    });
  });

  describe('when a range reaches past two years from today', () => {
    /** Moves today by whole days and years, at a fixed UTC time. */
    const createDayFromToday = (params: {
      readonly years: number;
      readonly days: number;
    }): string => {
      const today = new Date();
      return new Date(
        Date.UTC(
          today.getUTCFullYear() + params.years,
          today.getUTCMonth(),
          today.getUTCDate() + params.days,
          0,
          0,
        ),
      ).toISOString();
    };

    it('creates days only up to the limit', async () => {
      await createEvent({
        startsAt: createDayFromToday({ years: 2, days: -3 }),
        endsAt: createDayFromToday({ years: 2, days: -2 }),
        repeat: { frequency: 'daily', until: null },
      });

      const listed = await listEvents({
        from: createDayFromToday({ years: 2, days: -10 }),
        to: createDayFromToday({ years: 2, days: 10 }),
      });

      assert.deepStrictEqual(
        listed.map((event) => event.startsAt),
        [-3, -2, -1, 0].map((days) => createDayFromToday({ years: 2, days })),
      );
    });

    it('creates nothing for a series starting beyond the limit', async () => {
      await createEvent({
        startsAt: createDayFromToday({ years: 3, days: 0 }),
        endsAt: createDayFromToday({ years: 3, days: 1 }),
        repeat: { frequency: 'daily', until: null },
      });

      const listed = await listEvents({
        from: createDayFromToday({ years: 3, days: 0 }),
        to: createDayFromToday({ years: 3, days: 7 }),
      });

      assert.deepStrictEqual(listed, []);
    });
  });

  describe('when one day of a series changes', () => {
    it('keeps a deleted day deleted', async () => {
      const listed = await createDailySeries();
      const { id } = findEventOn(listed, '04');

      const removal = await removeEvent({ id, scope: 'one' });

      assert.deepStrictEqual(removal, { status: 200, body: { ok: true, value: { id } } });
      assert.deepStrictEqual(
        (await listEvents(FIRST_WEEK)).map((event) => event.startsAt.slice(8, 10)),
        ['02', '03', '05', '06', '07', '08'],
      );
    });

    it('keeps an edited and moved day edited', async () => {
      const listed = await createDailySeries();
      const { id } = findEventOn(listed, '04');

      const change = await changeEvent({
        id,
        scope: 'one',
        overrides: {
          title: 'Moved',
          description: null,
          tags: ['home'],
          startsAt: '2026-03-04T15:00:00.000Z',
          endsAt: '2026-03-04T16:00:00.000Z',
        },
      });

      assert.deepStrictEqual(change, {
        status: 200,
        body: { ok: true, value: { startsAt: '2026-03-04T15:00:00.000Z' } },
      });
      const relisted = await listEvents(FIRST_WEEK);
      const edited = findEventOn(relisted, '04');
      assert.equal(relisted.length, 7);
      assert.deepStrictEqual(
        [edited.id, edited.title, edited.description, edited.tags, edited.repeat],
        [id, 'Moved', null, ['home'], { frequency: 'daily', until: null }],
      );
    });
  });

  describe('when a day and all later ones are deleted', () => {
    it('keeps earlier days and removes later ones, including moved days', async () => {
      const listed = await createDailySeries();
      await changeEvent({
        id: findEventOn(listed, '06').id,
        scope: 'one',
        overrides: {
          startsAt: '2026-03-02T12:00:00.000Z',
          endsAt: '2026-03-02T13:00:00.000Z',
        },
      });

      const removal = await removeEvent({
        id: findEventOn(listed, '04').id,
        scope: 'thisAndLater',
      });

      assert.equal(removal.status, 200);
      const relisted = await listEvents(FIRST_WEEK);
      assert.deepStrictEqual(describeDays(relisted), ['02T09:00 Standup', '03T09:00 Standup']);
      assert.equal(relisted[0]?.repeat?.until, '2026-03-03T09:00:00.001Z');
    });

    it('ends a series at its last existing date when dates were skipped', async () => {
      await createEvent({
        startsAt: '2026-01-31T09:00:00.000Z',
        endsAt: '2026-01-31T09:30:00.000Z',
        repeat: { frequency: 'monthly', until: null },
      });
      const listed = await listEvents({
        from: '2026-03-15T00:00:00.000Z',
        to: '2026-04-15T00:00:00.000Z',
      });

      await removeEvent({ id: findEventOn(listed, '31').id, scope: 'thisAndLater' });

      const [remaining] = await listEvents({
        from: '2026-01-15T00:00:00.000Z',
        to: '2026-02-15T00:00:00.000Z',
      });
      assert.equal(remaining?.repeat?.until, '2026-01-31T09:00:00.001Z');
    });

    it('removes the whole series when the day is its first', async () => {
      const listed = await createDailySeries();

      await removeEvent({ id: findEventOn(listed, '02').id, scope: 'thisAndLater' });

      assert.deepStrictEqual(await readStoredEvents(), {
        templates: [],
        events: [],
        eventTags: [],
      });
    });
  });

  describe('when a day and all later ones are edited', () => {
    const laterOverrides = {
      title: 'Planning',
      tags: ['home'],
      startsAt: '2026-03-04T11:00:00.000Z',
      endsAt: '2026-03-04T12:00:00.000Z',
      repeat: { frequency: 'daily', until: null },
    };

    it('keeps earlier days and replaces later ones, including moved and deleted days', async () => {
      const listed = await createDailySeries();
      await changeEvent({
        id: findEventOn(listed, '06').id,
        scope: 'one',
        overrides: {
          title: 'Moved',
          startsAt: '2026-03-02T12:00:00.000Z',
          endsAt: '2026-03-02T13:00:00.000Z',
        },
      });
      await removeEvent({ id: findEventOn(listed, '07').id, scope: 'one' });

      const change = await changeEvent({
        id: findEventOn(listed, '04').id,
        scope: 'thisAndLater',
        overrides: laterOverrides,
      });

      assert.deepStrictEqual(change, {
        status: 200,
        body: { ok: true, value: { startsAt: '2026-03-04T11:00:00.000Z' } },
      });
      const relisted = await listEvents(FIRST_WEEK);
      assert.deepStrictEqual(describeDays(relisted), [
        '02T09:00 Standup',
        '03T09:00 Standup',
        '04T11:00 Planning',
        '05T11:00 Planning',
        '06T11:00 Planning',
        '07T11:00 Planning',
        '08T11:00 Planning',
      ]);
      assert.deepStrictEqual(
        relisted.map((event) => event.tags[0]),
        ['work', 'work', 'home', 'home', 'home', 'home', 'home'],
      );
    });

    it('replaces the whole series when the day is its first', async () => {
      const listed = await createDailySeries();

      await changeEvent({
        id: findEventOn(listed, '02').id,
        scope: 'thisAndLater',
        overrides: { ...laterOverrides, repeat: { frequency: 'weekly', until: null } },
      });

      assert.equal((await getContext().database.select().from(eventTemplates)).length, 1);
      assert.deepStrictEqual(describeDays(await listEvents(FIRST_WEEK)), ['04T11:00 Planning']);
    });

    it('ends the series and keeps the day alone when the repeat is removed', async () => {
      const listed = await createDailySeries();
      const { id } = findEventOn(listed, '04');

      const change = await changeEvent({
        id,
        scope: 'thisAndLater',
        overrides: { ...laterOverrides, repeat: null },
      });

      assert.equal(change.status, 200);
      const relisted = await listEvents(FIRST_WEEK);
      assert.deepStrictEqual(describeDays(relisted), [
        '02T09:00 Standup',
        '03T09:00 Standup',
        '04T11:00 Planning',
      ]);
      const single = findEventOn(relisted, '04');
      assert.deepStrictEqual([single.id, single.tags, single.repeat], [id, ['home'], null]);
    });

    it('removes the series and keeps the day when the repeat is removed from its first', async () => {
      const listed = await createDailySeries();

      await changeEvent({
        id: findEventOn(listed, '02').id,
        scope: 'thisAndLater',
        overrides: { ...laterOverrides, repeat: null },
      });

      assert.deepStrictEqual(await getContext().database.select().from(eventTemplates), []);
      assert.deepStrictEqual(describeDays(await listEvents(FIRST_WEEK)), ['04T11:00 Planning']);
    });
  });

  describe('when the event does not repeat', () => {
    /** Creates the event and returns it as listed. */
    const createSingleEvent = async (): Promise<EventBody> => {
      await createEvent();
      const [created] = await listEvents(FIRST_WEEK);
      assert.ok(created);
      return created;
    };

    for (const scope of Object.values(EventScope)) {
      it(`edits it with the scope ${scope}`, async () => {
        const { id } = await createSingleEvent();

        await changeEvent({ id, scope, overrides: { title: 'Retro', tags: [] } });

        const relisted = await listEvents(FIRST_WEEK);
        assert.deepStrictEqual(
          relisted.map((event) => [event.id, event.title, event.tags, event.repeat]),
          [[id, 'Retro', [], null]],
        );
      });

      it(`deletes it with the scope ${scope}`, async () => {
        const { id } = await createSingleEvent();

        const removal = await removeEvent({ id, scope });

        assert.deepStrictEqual(removal, { status: 200, body: { ok: true, value: { id } } });
        assert.deepStrictEqual(await readStoredEvents(), {
          templates: [],
          events: [],
          eventTags: [],
        });
      });
    }

    it('turns it into a series when later days get a repeat', async () => {
      const { id } = await createSingleEvent();

      const change = await changeEvent({
        id,
        scope: 'thisAndLater',
        overrides: { repeat: { frequency: 'daily', until: null } },
      });

      assert.equal(change.status, 200);
      const relisted = await listEvents(FIRST_WEEK);
      assert.equal(relisted.length, 7);
      assert.deepStrictEqual(relisted[0]?.repeat, { frequency: 'daily', until: null });
    });
  });

  describe('when listing a range', () => {
    it('returns every overlapping event, oldest first', async () => {
      const blocks = [
        ['ends at from', '2026-03-01T22:00:00.000Z', '2026-03-02T00:00:00.000Z'],
        ['starts at to', '2026-03-09T00:00:00.000Z', '2026-03-09T01:00:00.000Z'],
        ['last', '2026-03-08T23:59:59.999Z', '2026-03-09T02:00:00.000Z'],
        ['began before', '2026-02-01T00:00:00.000Z', '2026-03-02T00:00:00.001Z'],
        ['spans', '2026-02-15T00:00:00.000Z', '2026-04-01T00:00:00.000Z'],
      ];
      await Promise.all(
        blocks.map(([title, startsAt, endsAt]) => createEvent({ title, startsAt, endsAt })),
      );

      const listed = await listEvents(FIRST_WEEK);

      assert.deepStrictEqual(
        listed.map((event) => event.title),
        ['began before', 'spans', 'last'],
      );
    });

    it('keeps only events carrying every requested tag', async () => {
      await createEvent({ title: 'Both', tags: ['work', 'home'] });
      await createEvent({ title: 'Work', tags: ['work'] });
      await createEvent({
        title: 'Series',
        tags: ['home'],
        repeat: { frequency: 'weekly', until: null },
      });

      const filtered = await listEvents({ ...FIRST_WEEK, tags: 'Work,home' });

      assert.deepStrictEqual(
        filtered.map((event) => [event.title, event.tags]),
        [['Both', ['home', 'work']]],
      );
    });

    it('returns nothing for an unknown tag', async () => {
      await createEvent();

      assert.deepStrictEqual(await listEvents({ ...FIRST_WEEK, tags: 'work,unknown' }), []);
    });

    it('returns one event by its identifier', async () => {
      const [listed] = await createDailySeries();
      assert.ok(listed);

      const response = await sendEventRequest({ method: 'GET', path: `/api/events/${listed.id}` });

      assert.deepStrictEqual(response, { status: 200, body: { ok: true, value: listed } });
    });
  });

  describe('when the request is refused', () => {
    const endpoints = [
      ['GET', '/api/events?from=2026-03-02T00:00:00.000Z&to=2026-03-09T00:00:00.000Z'],
      ['GET', '/api/events/any'],
      ['POST', '/api/events'],
      ['PUT', '/api/events/any'],
      ['DELETE', '/api/events/any'],
    ] as const;

    for (const [method, path] of endpoints) {
      it(`rejects ${method} ${path} without an access token`, async () => {
        const response = await getContext().fetch(path, { method, authenticated: false });

        assert.equal(response.status, 401);
      });
    }

    const invalidRequests = new Map<string, SendEventRequestParams>([
      [
        'a block that ends before it starts',
        {
          method: 'POST',
          path: '/api/events',
          body: createEventBody({ endsAt: '2026-03-02T08:00:00.000Z' }),
        },
      ],
      [
        'a repeating block longer than its period',
        {
          method: 'POST',
          path: '/api/events',
          body: createEventBody({
            endsAt: '2026-03-04T09:00:00.000Z',
            repeat: { frequency: 'daily', until: null },
          }),
        },
      ],
      [
        'a range longer than 32 days',
        {
          method: 'GET',
          path: '/api/events?from=2026-03-01T00:00:00.000Z&to=2026-04-03T00:00:00.000Z',
        },
      ],
      [
        'a change without a scope',
        { method: 'PUT', path: '/api/events/any', body: { event: createEventBody() } },
      ],
      ['a removal without a scope', { method: 'DELETE', path: '/api/events/any', body: {} }],
    ]);

    for (const [requestName, request] of invalidRequests) {
      it(`rejects ${requestName} and stores nothing`, async () => {
        const response = await sendEventRequest(request);

        assert.deepStrictEqual(response, {
          status: 400,
          body: { ok: false, error: 'Invalid request' },
        });
        assert.deepStrictEqual(await readStoredEvents(), {
          templates: [],
          events: [],
          eventTags: [],
        });
      });
    }

    const missingEventRequests = [
      { method: 'GET', body: undefined },
      { method: 'PUT', body: { scope: 'one', event: createEventBody() } },
      { method: 'PUT', body: { scope: 'thisAndLater', event: createEventBody() } },
      { method: 'DELETE', body: { scope: 'one' } },
      { method: 'DELETE', body: { scope: 'thisAndLater' } },
    ];
    const notFound = { status: 404, body: { ok: false, error: 'Event not found' } };

    for (const { method, body } of missingEventRequests) {
      const scope = body === undefined ? '' : ` with the scope ${body.scope}`;

      it(`answers 404 to ${method}${scope} for an unknown event`, async () => {
        const response = await sendEventRequest({ method, path: '/api/events/unknown', body });

        assert.deepStrictEqual(response, notFound);
      });

      it(`answers 404 to ${method}${scope} for another user's event and changes nothing`, async () => {
        const { database } = getContext();
        await seedOtherUser(database);
        const listed = await createDailySeries();
        await database.update(eventTemplates).set({ userId: 'e2e-other-user' });
        await database.update(events).set({ userId: 'e2e-other-user' });
        const storedBefore = await readStoredEvents();

        const response = await sendEventRequest({
          method,
          path: `/api/events/${findEventOn(listed, '04').id}`,
          body,
        });

        assert.deepStrictEqual(response, notFound);
        assert.deepStrictEqual(await readStoredEvents(), storedBefore);
      });
    }

    it("neither lists another user's events nor creates their days", async () => {
      const { database } = getContext();
      await seedOtherUser(database);
      await createDailySeries();
      await database.update(eventTemplates).set({ userId: 'e2e-other-user' });
      await database.update(events).set({ userId: 'e2e-other-user' });
      await database.update(tags).set({ userId: 'e2e-other-user' }).where(eq(tags.label, 'work'));
      const storedBefore = await readStoredEvents();

      const listed = await listEvents({
        from: '2026-03-02T00:00:00.000Z',
        to: '2026-03-20T00:00:00.000Z',
      });

      assert.deepStrictEqual(listed, []);
      assert.deepStrictEqual(await readStoredEvents(), storedBefore);
    });
  });
});
