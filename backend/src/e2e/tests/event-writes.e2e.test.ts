import { strict as assert } from 'node:assert';
import { after, afterEach, before, describe, it } from 'node:test';
import { eventTags, eventTemplateTags, eventTemplates, events, tags } from '../../database/schema';
import type { Database } from '../../modules/Database';
import {
  createMissingEvents,
  writeMissingEvents,
} from '../../modules/events/services/create-missing-events';
import {
  convertToSeries,
  detachSeriesDay,
  removeLaterDays,
  removeSeriesDay,
  replaceLaterDays,
} from '../../modules/events/services/series-writes';
import { eventServiceFactory } from '../../modules/events/services/event-service';
import {
  EventError,
  EventScope,
  type EventTarget,
  type SeriesInput,
} from '../../modules/events/types';
import { createApiTestContext, type ApiTestContext } from '../api-test-context';

const testState: { context: ApiTestContext | null } = { context: null };
/** Returns the started module harness or reports an invalid test lifecycle. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Event writes test context was not started');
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

const USER_ID = 'e2e-test-user';
const NOW = new Date('2026-03-01T00:00:00.000Z');
const TIMESTAMPS = { createdAt: NOW, updatedAt: NOW };
const STORED_REVISION = 3;

const TEMPLATE = {
  id: 'template',
  userId: USER_ID,
  title: 'Standup',
  description: null,
  startsAt: new Date('2026-03-02T09:00:00.000Z'),
  endsAt: new Date('2026-03-02T09:30:00.000Z'),
  frequency: 'daily' as const,
  repeatUntil: null,
  generatedUntil: new Date('2026-03-04T00:00:00.000Z'),
  revision: STORED_REVISION,
  ...TIMESTAMPS,
};

const SERIES_DAY = {
  id: 'day-2',
  userId: USER_ID,
  title: 'Standup',
  description: null,
  startsAt: new Date('2026-03-03T09:00:00.000Z'),
  endsAt: new Date('2026-03-03T09:30:00.000Z'),
  templateId: 'template',
  templateSlotAt: new Date('2026-03-03T09:00:00.000Z'),
  ...TIMESTAMPS,
};

const SINGLE_EVENT = { ...SERIES_DAY, id: 'single', templateId: null, templateSlotAt: null };

const INPUT: SeriesInput = {
  title: 'Planning',
  description: null,
  tags: ['work'],
  startsAt: new Date('2026-03-03T11:00:00.000Z'),
  endsAt: new Date('2026-03-03T12:00:00.000Z'),
  repeat: { frequency: 'daily', until: null },
};

/** Stores one tagged series with its first two days. */
const seedSeries = async (database: Database): Promise<void> => {
  await database
    .insert(tags)
    .values({ id: 'tag-work', userId: USER_ID, label: 'work', createdAt: NOW });
  await database.insert(eventTemplates).values(TEMPLATE);
  await database.insert(eventTemplateTags).values({ templateId: 'template', tagId: 'tag-work' });
  await database.insert(events).values([
    {
      ...SERIES_DAY,
      id: 'day-1',
      startsAt: TEMPLATE.startsAt,
      endsAt: TEMPLATE.endsAt,
      templateSlotAt: TEMPLATE.startsAt,
    },
    SERIES_DAY,
  ]);
  await database.insert(eventTags).values({ eventId: 'day-2', tagId: 'tag-work' });
};

/** Reads everything stored about events, to prove a stale write changed nothing. */
const readStoredEvents = async (database: Database): Promise<unknown> => ({
  templates: await database.select().from(eventTemplates).orderBy(eventTemplates.id),
  templateTags: await database.select().from(eventTemplateTags),
  events: await database.select().from(events).orderBy(events.id),
  eventTags: await database.select().from(eventTags),
});

/** A series day as a request would have read it before another one changed the series. */
const STALE_SERIES = {
  template: { ...TEMPLATE, revision: STORED_REVISION - 1 },
  slotAt: SERIES_DAY.templateSlotAt,
};

/** Runs one write against the database and tells whether it applied. */
type RunWrite = (database: Database) => Promise<boolean>;

/** Wraps the database so another write lands just before the first batches. */
const createContendedDatabase = (params: {
  readonly database: Database;
  readonly contendedBatchCount: number;
}): Database => {
  const { database, contendedBatchCount } = params;
  const batch: Database['batch'] = async (statements) => {
    const [template] = await database.select().from(eventTemplates);
    const revision = template?.revision ?? STORED_REVISION;
    if (revision < STORED_REVISION + contendedBatchCount) {
      await database.update(eventTemplates).set({ revision: revision + 1 });
    }
    return database.batch(statements);
  };
  return Object.create(database, { batch: { value: batch } });
};

describe('event writes', () => {
  afterEach(async () => {
    await getContext().reset();
  });

  describe('when the series revision no longer matches', () => {
    const target = { event: SERIES_DAY, series: STALE_SERIES };
    const firstDaySeries = { ...STALE_SERIES, slotAt: TEMPLATE.startsAt };
    const change = { tagIds: ['tag-work'], now: NOW };
    const staleWrites = new Map<string, RunWrite>([
      [
        'creates no days',
        (database) =>
          writeMissingEvents({
            database,
            templates: [STALE_SERIES.template],
            horizon: new Date('2026-03-10T00:00:00.000Z'),
            now: NOW,
          }),
      ],
      [
        'replaces no later days',
        (database) => replaceLaterDays({ ...target, ...change, database, input: INPUT }),
      ],
      [
        'replaces nothing from the first day',
        (database) =>
          replaceLaterDays({
            ...change,
            database,
            event: SERIES_DAY,
            series: firstDaySeries,
            input: INPUT,
          }),
      ],
      [
        'detaches no day',
        (database) => detachSeriesDay({ ...target, ...change, database, details: INPUT }),
      ],
      [
        'removes no later days',
        (database) => removeLaterDays({ database, series: STALE_SERIES, now: NOW }),
      ],
      [
        'removes no series',
        (database) => removeLaterDays({ database, series: firstDaySeries, now: NOW }),
      ],
    ]);

    for (const [behaviour, runWrite] of staleWrites) {
      it(behaviour, async () => {
        const { database } = getContext();
        await seedSeries(database);
        const storedBefore = await readStoredEvents(database);

        const wasApplied = await runWrite(database);

        assert.equal(wasApplied, false);
        assert.deepStrictEqual(await readStoredEvents(database), storedBefore);
      });
    }
  });

  describe('when a one-time event was already turned into a series', () => {
    const conversions = new Map<string, EventTarget['event']>([
      ['and is gone', { ...SINGLE_EVENT, id: 'gone' }],
      ['and now belongs to a series', SERIES_DAY],
    ]);

    for (const [situation, event] of conversions) {
      it(`creates no second series ${situation}`, async () => {
        const { database } = getContext();
        await seedSeries(database);
        const storedBefore = await readStoredEvents(database);

        const wasApplied = await convertToSeries({
          database,
          event,
          input: INPUT,
          tagIds: ['tag-work'],
          now: NOW,
        });

        assert.equal(wasApplied, false);
        assert.deepStrictEqual(await readStoredEvents(database), storedBefore);
      });
    }
  });

  describe('when another request writes the series while days are created', () => {
    it('reads the series again and creates the days', async () => {
      const { database } = getContext();
      await seedSeries(database);

      await createMissingEvents({
        database: createContendedDatabase({ database, contendedBatchCount: 1 }),
        userId: USER_ID,
        rangeEnd: new Date('2026-03-06T00:00:00.000Z'),
        now: NOW,
      });

      assert.equal((await database.select().from(events)).length, 4);
    });

    it('fails instead of returning a range with missing days forever', async () => {
      const { database } = getContext();
      await seedSeries(database);

      await assert.rejects(
        createMissingEvents({
          database: createContendedDatabase({ database, contendedBatchCount: 100 }),
          userId: USER_ID,
          rangeEnd: new Date('2026-03-06T00:00:00.000Z'),
          now: NOW,
        }),
        { message: 'Events kept changing while missing days were created' },
      );
      assert.equal((await database.select().from(events)).length, 2);
    });
  });

  describe('when days are created', () => {
    it('copies the series tags, moves the marker and raises the revision', async () => {
      const { database } = getContext();
      await seedSeries(database);

      const wasApplied = await writeMissingEvents({
        database,
        templates: [TEMPLATE],
        horizon: new Date('2026-03-06T00:00:00.000Z'),
        now: NOW,
      });

      assert.equal(wasApplied, true);
      const [template] = await database.select().from(eventTemplates);
      assert.deepStrictEqual(
        [template?.generatedUntil.toISOString(), template?.revision],
        ['2026-03-06T00:00:00.000Z', STORED_REVISION + 1],
      );
      const created = await database.select().from(events).orderBy(events.startsAt);
      assert.deepStrictEqual(
        created.slice(2).map((event) => [event.startsAt.toISOString(), event.endsAt.toISOString()]),
        [
          ['2026-03-04T09:00:00.000Z', '2026-03-04T09:30:00.000Z'],
          ['2026-03-05T09:00:00.000Z', '2026-03-05T09:30:00.000Z'],
        ],
      );
      assert.equal((await database.select().from(eventTags)).length, 3);
    });

    it('creates more days than one insert holds', async () => {
      const { database } = getContext();
      await database
        .insert(eventTemplates)
        .values({ ...TEMPLATE, generatedUntil: TEMPLATE.startsAt });

      await writeMissingEvents({
        database,
        templates: [{ ...TEMPLATE, generatedUntil: TEMPLATE.startsAt }],
        horizon: new Date('2029-03-02T00:00:00.000Z'),
        now: NOW,
      });

      assert.equal(await database.$count(events), 1096);
    });

    it('stops two years after the given time', async () => {
      const { database } = getContext();
      await database.insert(eventTemplates).values({
        ...TEMPLATE,
        startsAt: new Date('2028-02-27T09:00:00.000Z'),
        endsAt: new Date('2028-02-27T09:30:00.000Z'),
        generatedUntil: new Date('2028-02-27T09:00:00.000Z'),
      });

      await createMissingEvents({
        database,
        userId: USER_ID,
        rangeEnd: new Date('2028-04-01T00:00:00.000Z'),
        now: NOW,
      });

      const [template] = await database.select().from(eventTemplates);
      assert.equal(template?.generatedUntil.toISOString(), '2028-03-01T00:00:00.000Z');
      assert.equal(await database.$count(events), 3);
    });
  });

  describe('when one day of a series is removed', () => {
    const series = { template: TEMPLATE, slotAt: SERIES_DAY.templateSlotAt };

    it('makes a change of later days that was read before fail', async () => {
      const { database } = getContext();
      await seedSeries(database);

      await removeSeriesDay({ database, event: SERIES_DAY, series });

      const wasApplied = await removeLaterDays({ database, series, now: NOW });
      assert.equal(wasApplied, false);
    });

    it('leaves the series untouched when the day is already gone', async () => {
      const { database } = getContext();
      await seedSeries(database);
      const storedBefore = await readStoredEvents(database);

      const wasApplied = await removeSeriesDay({
        database,
        event: { ...SERIES_DAY, id: 'gone' },
        series,
      });

      assert.equal(wasApplied, false);
      assert.deepStrictEqual(await readStoredEvents(database), storedBefore);
    });
  });

  describe('when the series changes between reading and writing a request', () => {
    const conflict = { ok: false, error: EventError.Conflict };

    it('reports a conflict for a change of later days', async () => {
      const { database } = getContext();
      await seedSeries(database);
      const service = eventServiceFactory({
        database: createContendedDatabase({ database, contendedBatchCount: 1 }),
        userId: USER_ID,
        now: NOW,
      });

      const updateResult = await service.update({
        id: SERIES_DAY.id,
        change: { scope: EventScope.ThisAndLater, event: INPUT },
      });

      assert.deepStrictEqual(updateResult, conflict);
      assert.equal(await database.$count(events), 2);
    });

    it('reports a conflict for a removal of later days', async () => {
      const { database } = getContext();
      await seedSeries(database);
      const service = eventServiceFactory({
        database: createContendedDatabase({ database, contendedBatchCount: 1 }),
        userId: USER_ID,
        now: NOW,
      });

      const removalResult = await service.remove({
        id: SERIES_DAY.id,
        scope: EventScope.ThisAndLater,
      });

      assert.deepStrictEqual(removalResult, conflict);
      assert.equal(await database.$count(events), 2);
    });
  });
});
