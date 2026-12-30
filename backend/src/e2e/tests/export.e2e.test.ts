import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import {
  eventTags,
  eventTemplateTags,
  eventTemplates,
  events,
  expenseTags,
  expenses,
  noteLinks,
  noteTags,
  noteTasks,
  notes,
  tags,
  taskLinks,
  taskNotes,
  taskTags,
  tasks,
  views,
  viewTags,
} from '../../database/schema';
import type { Database } from '../../modules/Database';
import { createApiTestContext, type ApiTestContext } from '../api-test-context';
import { seedOtherUser } from '../fixtures';

const COLLECTIONS = [
  'notes',
  'tasks',
  'expenses',
  'views',
  'tags',
  'events',
  'eventTemplates',
] as const;
type Collection = (typeof COLLECTIONS)[number];

const OWNER_ID = 'e2e-test-user';
const OTHER_OWNER_ID = 'e2e-other-user';
const MULTI_PAGE_RECORD_COUNT = 120;
const FULL_PAGE_RECORD_COUNT = 50;
const MAX_REQUESTS_PER_WALK = 10;
const MAX_BOUND_PARAMETERS = 100;

const CREATED_AT = new Date('2026-01-02T03:04:05.000Z');
const UPDATED_AT = new Date('2026-01-03T04:05:06.000Z');
const EVENT_TIMES = {
  startsAt: new Date('2026-02-01T09:00:00.000Z'),
  endsAt: new Date('2026-02-01T10:00:00.000Z'),
};
const SERIALIZED_EVENT_TIMES = {
  startsAt: '2026-02-01T09:00:00.000Z',
  endsAt: '2026-02-01T10:00:00.000Z',
};
const TIMESTAMPS = { createdAt: CREATED_AT, updatedAt: UPDATED_AT };
const SERIALIZED_TIMESTAMPS = {
  createdAt: CREATED_AT.toISOString(),
  updatedAt: UPDATED_AT.toISOString(),
};

const RELATION_FIELDS: readonly string[] = ['tags', 'linkedTaskIds', 'linkedNoteIds'];

interface ExportedRecord {
  readonly id: string;
  readonly [field: string]: unknown;
}

interface ExportResponseBody {
  readonly ok: boolean;
  readonly value: {
    readonly records: readonly ExportedRecord[];
    readonly nextCursor: string | null;
  };
}

const testState: { context: ApiTestContext | null } = { context: null };
/** Returns the started module harness or reports an invalid test lifecycle. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Export test context was not started');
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

/** Runs one case against the shared database and always restores it for the next one. */
const runWithCleanDatabase = async (
  runCase: (context: ApiTestContext) => Promise<void>,
): Promise<void> => {
  const context = getContext();
  try {
    await runCase(context);
  } finally {
    await context.reset();
  }
};

interface ReadExportPageParams {
  readonly collection: Collection;
  readonly cursor: string | null;
}

/** Requests one page through the public endpoint and requires it to succeed. */
const readExportPage = async ({
  collection,
  cursor,
}: ReadExportPageParams): Promise<ExportResponseBody['value']> => {
  const query = cursor === null ? '' : `?cursor=${encodeURIComponent(cursor)}`;
  const response = await getContext().fetch(`/api/export/${collection}${query}`);
  assert.equal(response.status, 200);
  const body = (await response.json()) as ExportResponseBody;
  assert.equal(body.ok, true);
  return body.value;
};

interface WalkCollectionParams {
  readonly collection: Collection;
  readonly cursor?: string | null;
  readonly requestCount?: number;
}

/** Follows `nextCursor` until it is `null`, as a backup client does. */
const walkCollection = async ({
  collection,
  cursor = null,
  requestCount = 1,
}: WalkCollectionParams): Promise<readonly ExportedRecord[]> => {
  assert.ok(requestCount <= MAX_REQUESTS_PER_WALK, `${collection} cursor never ended`);
  const page = await readExportPage({ collection, cursor });
  if (page.nextCursor === null) return page.records;

  assert.equal(typeof page.nextCursor, 'string');
  return [
    ...page.records,
    ...(await walkCollection({
      collection,
      cursor: page.nextCursor,
      requestCount: requestCount + 1,
    })),
  ];
};

/** Orders records and their relation arrays so assertions do not depend on storage order. */
const sortExportedRecords = (records: readonly ExportedRecord[]): readonly ExportedRecord[] =>
  records
    .map(
      (record) =>
        Object.fromEntries(
          Object.entries(record).map(([field, fieldValue]) => [
            field,
            RELATION_FIELDS.includes(field) ? [...(fieldValue as string[])].sort() : fieldValue,
          ]),
        ) as ExportedRecord,
    )
    .sort((left, right) => left.id.localeCompare(right.id));

/** Splits rows so that one insert statement stays within D1's parameter limit. */
const chunkRows = <Row extends object>(rows: readonly Row[]): Row[][] => {
  const rowsPerChunk = Math.floor(MAX_BOUND_PARAMETERS / Object.keys(rows[0] ?? {}).length);
  return Array.from({ length: Math.ceil(rows.length / rowsPerChunk) }, (_, chunkIndex) =>
    rows.slice(chunkIndex * rowsPerChunk, (chunkIndex + 1) * rowsPerChunk),
  );
};

interface InsertInChunksParams<Row> {
  readonly rows: readonly Row[];
  readonly insertChunk: (chunk: Row[]) => PromiseLike<unknown>;
}

/** Inserts chunks one after another so seeding does not contend for the local database. */
const insertInChunks = async <Row extends object>({
  rows,
  insertChunk,
}: InsertInChunksParams<Row>): Promise<void> =>
  chunkRows(rows).reduce<Promise<void>>(async (previousInsert, chunk) => {
    await previousInsert;
    await insertChunk(chunk);
  }, Promise.resolve());

interface LinkedRecordsParams {
  readonly userId: string;
  readonly ownerSuffix: string;
  readonly recordCount: number;
}

interface RecordPosition {
  readonly collection: Collection;
  readonly position: number;
}

interface CreateRecordIdParams extends RecordPosition {
  readonly ownerSuffix: string;
}

/** Builds the identifier of the generated record at one position. */
const createRecordId = ({ collection, position, ownerSuffix }: CreateRecordIdParams): string =>
  `${collection}-${String(position).padStart(3, '0')}-${ownerSuffix}`;

/**
 * Describes generated records that each relate to records at their own position, so a relation
 * attached to the wrong record or lost between pages changes the expected export.
 */
const createLinkedRecords = ({
  userId,
  ownerSuffix,
  recordCount,
}: LinkedRecordsParams): Readonly<Record<Collection, readonly ExportedRecord[]>> => {
  const positions = Array.from({ length: recordCount }, (_, position) => position);
  // Names the record of one collection at one position.
  const resolveRecordId = ({ collection, position }: RecordPosition): string =>
    createRecordId({ collection, position: position % recordCount, ownerSuffix });
  // Gives every position its own label, shared by the records at that position.
  const createLabel = (position: number): string => `label-${position}-${ownerSuffix}`;

  return {
    tags: positions.map((position) => ({
      id: resolveRecordId({ collection: 'tags', position }),
      userId,
      label: createLabel(position),
      createdAt: SERIALIZED_TIMESTAMPS.createdAt,
    })),
    notes: positions.map((position) => ({
      id: resolveRecordId({ collection: 'notes', position }),
      userId,
      title: `Note ${position}`,
      body: `Body ${position}`,
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
      linkedTaskIds: [resolveRecordId({ collection: 'tasks', position })],
      linkedNoteIds: [resolveRecordId({ collection: 'notes', position: position + 1 })],
    })),
    tasks: positions.map((position) => ({
      id: resolveRecordId({ collection: 'tasks', position }),
      userId,
      title: `Task ${position}`,
      description: `Description ${position}`,
      dueTo: '2026-02-01',
      status: 'undone',
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
      linkedTaskIds: [resolveRecordId({ collection: 'tasks', position: position + 1 })],
      linkedNoteIds: [resolveRecordId({ collection: 'notes', position })],
    })),
    expenses: positions.map((position) => ({
      id: resolveRecordId({ collection: 'expenses', position }),
      userId,
      amount: -(position + 1),
      description: `Expense ${position}`,
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
    })),
    views: positions.map((position) => ({
      id: resolveRecordId({ collection: 'views', position }),
      userId,
      type: 'note',
      title: `View ${position}`,
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
    })),
    eventTemplates: positions.map((position) => ({
      id: resolveRecordId({ collection: 'eventTemplates', position }),
      userId,
      title: `Series ${position}`,
      description: null,
      ...SERIALIZED_EVENT_TIMES,
      frequency: 'weekly',
      repeatUntil: null,
      generatedUntil: SERIALIZED_EVENT_TIMES.endsAt,
      revision: 1,
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
    })),
    events: positions.map((position) => ({
      id: resolveRecordId({ collection: 'events', position }),
      userId,
      title: `Event ${position}`,
      description: `Description ${position}`,
      ...SERIALIZED_EVENT_TIMES,
      templateId: resolveRecordId({ collection: 'eventTemplates', position }),
      templateSlotAt: SERIALIZED_EVENT_TIMES.startsAt,
      ...SERIALIZED_TIMESTAMPS,
      tags: [createLabel(position)],
    })),
  };
};

interface SeedLinkedRecordsParams extends LinkedRecordsParams {
  readonly database: Database;
}

/** Stores the records described by `createLinkedRecords`, owners before their link rows. */
const seedLinkedRecords = async ({
  database,
  ...recordsParams
}: SeedLinkedRecordsParams): Promise<void> => {
  const { userId, ownerSuffix, recordCount } = recordsParams;
  const positions = Array.from({ length: recordCount }, (_, position) => position);
  // Names the record of one collection at one position.
  const resolveRecordId = ({ collection, position }: RecordPosition): string =>
    createRecordId({ collection, position: position % recordCount, ownerSuffix });

  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'tags', position }),
      userId,
      label: `label-${position}-${ownerSuffix}`,
      createdAt: CREATED_AT,
    })),
    insertChunk: (chunk) => database.insert(tags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'notes', position }),
      userId,
      title: `Note ${position}`,
      body: `Body ${position}`,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(notes).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'tasks', position }),
      userId,
      title: `Task ${position}`,
      description: `Description ${position}`,
      dueTo: '2026-02-01',
      status: 'undone' as const,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(tasks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'expenses', position }),
      userId,
      amount: -(position + 1),
      description: `Expense ${position}`,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(expenses).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'views', position }),
      userId,
      type: 'note' as const,
      title: `View ${position}`,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(views).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'eventTemplates', position }),
      userId,
      title: `Series ${position}`,
      ...EVENT_TIMES,
      frequency: 'weekly' as const,
      generatedUntil: EVENT_TIMES.endsAt,
      revision: 1,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(eventTemplates).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      id: resolveRecordId({ collection: 'events', position }),
      userId,
      title: `Event ${position}`,
      description: `Description ${position}`,
      ...EVENT_TIMES,
      templateId: resolveRecordId({ collection: 'eventTemplates', position }),
      templateSlotAt: EVENT_TIMES.startsAt,
      ...TIMESTAMPS,
    })),
    insertChunk: (chunk) => database.insert(events).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      templateId: resolveRecordId({ collection: 'eventTemplates', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(eventTemplateTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      eventId: resolveRecordId({ collection: 'events', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(eventTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(noteTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      taskId: resolveRecordId({ collection: 'tasks', position }),
    })),
    insertChunk: (chunk) => database.insert(noteTasks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      linkedNoteId: resolveRecordId({ collection: 'notes', position: position + 1 }),
    })),
    insertChunk: (chunk) => database.insert(noteLinks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(taskTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      linkedTaskId: resolveRecordId({ collection: 'tasks', position: position + 1 }),
    })),
    insertChunk: (chunk) => database.insert(taskLinks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      noteId: resolveRecordId({ collection: 'notes', position }),
    })),
    insertChunk: (chunk) => database.insert(taskNotes).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      expenseId: resolveRecordId({ collection: 'expenses', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(expenseTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      viewId: resolveRecordId({ collection: 'views', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    insertChunk: (chunk) => database.insert(viewTags).values(chunk),
  });
};

/** Walks every collection and requires exactly the expected records, each appearing once. */
const assertExportMatches = async (
  expectedRecords: Readonly<Record<Collection, readonly ExportedRecord[]>>,
): Promise<void> => {
  await COLLECTIONS.reduce<Promise<void>>(async (previousCheck, collection) => {
    await previousCheck;
    assert.deepEqual(
      sortExportedRecords(await walkCollection({ collection })),
      sortExportedRecords(expectedRecords[collection]),
      collection,
    );
  }, Promise.resolve());
};

/** Groups export behavior by its public read endpoint. */
test('GET /api/export/:collection', async (suite) => {
  await suite.test('rejects requests without an access token', async () => {
    const statuses = await Promise.all(
      [...COLLECTIONS, 'unknown'].map(
        async (collection) =>
          (await getContext().fetch(`/api/export/${collection}`, { authenticated: false })).status,
      ),
    );
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 401, 401, 401]);
  });

  await suite.test('rejects an unknown collection as an invalid request', async () => {
    const response = await getContext().fetch('/api/export/unknown');
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { ok: false, error: 'Invalid request' });
  });

  await suite.test('returns empty collections for an empty account', () =>
    runWithCleanDatabase(async () => {
      const pages = await Promise.all(
        COLLECTIONS.map((collection) => readExportPage({ collection, cursor: null })),
      );
      assert.deepEqual(
        pages,
        COLLECTIONS.map(() => ({ records: [], nextCursor: null })),
      );
    }),
  );

  await suite.test('exports the fields and relations of every collection', () =>
    runWithCleanDatabase(async ({ database }) => {
      const userId = OWNER_ID;
      await database.insert(tags).values([
        { id: 'tag-home', userId, label: 'home', createdAt: CREATED_AT },
        { id: 'tag-work', userId, label: 'work', createdAt: CREATED_AT },
      ]);
      await database.insert(notes).values([
        { id: 'note-bare', userId, title: 'Bare', body: '', ...TIMESTAMPS },
        { id: 'note-plan', userId, title: 'Plan', body: 'Milestones.', ...TIMESTAMPS },
      ]);
      await database.insert(tasks).values([
        { id: 'task-bare', userId, title: 'Bare', status: 'undone', ...TIMESTAMPS },
        {
          id: 'task-ship',
          userId,
          title: 'Ship',
          description: 'Release it.',
          dueTo: '2026-02-01',
          status: 'inProgress',
          ...TIMESTAMPS,
        },
      ]);
      await database.insert(expenses).values([
        { id: 'expense-bare', userId, amount: 100, ...TIMESTAMPS },
        { id: 'expense-host', userId, amount: -2500, description: 'Hosting', ...TIMESTAMPS },
      ]);
      await database.insert(views).values([
        { id: 'view-bare', userId, type: 'task', title: 'All', ...TIMESTAMPS },
        { id: 'view-work', userId, type: 'expense', title: 'Work', ...TIMESTAMPS },
      ]);
      await database.insert(eventTemplates).values({
        id: 'template-gym',
        userId,
        title: 'Gym',
        ...EVENT_TIMES,
        frequency: 'daily',
        repeatUntil: EVENT_TIMES.endsAt,
        generatedUntil: EVENT_TIMES.endsAt,
        revision: 2,
        ...TIMESTAMPS,
      });
      await database.insert(events).values([
        { id: 'event-bare', userId, title: 'Bare', ...EVENT_TIMES, ...TIMESTAMPS },
        {
          id: 'event-gym',
          userId,
          title: 'Gym',
          description: 'Legs.',
          ...EVENT_TIMES,
          templateId: 'template-gym',
          templateSlotAt: EVENT_TIMES.startsAt,
          ...TIMESTAMPS,
        },
      ]);
      await database.insert(eventTemplateTags).values({
        templateId: 'template-gym',
        tagId: 'tag-home',
      });
      await database.insert(eventTags).values({ eventId: 'event-gym', tagId: 'tag-work' });
      await database.insert(noteTags).values([
        { noteId: 'note-plan', tagId: 'tag-home' },
        { noteId: 'note-plan', tagId: 'tag-work' },
      ]);
      await database.insert(noteTasks).values([
        { noteId: 'note-plan', taskId: 'task-bare' },
        { noteId: 'note-plan', taskId: 'task-ship' },
      ]);
      await database.insert(noteLinks).values({ noteId: 'note-plan', linkedNoteId: 'note-bare' });
      await database.insert(taskTags).values({ taskId: 'task-ship', tagId: 'tag-work' });
      await database.insert(taskLinks).values({ taskId: 'task-ship', linkedTaskId: 'task-bare' });
      await database.insert(taskNotes).values({ taskId: 'task-ship', noteId: 'note-plan' });
      await database.insert(expenseTags).values({ expenseId: 'expense-host', tagId: 'tag-home' });
      await database.insert(viewTags).values({ viewId: 'view-work', tagId: 'tag-work' });

      const noRelations = { tags: [], linkedTaskIds: [], linkedNoteIds: [] };
      await assertExportMatches({
        eventTemplates: [
          {
            id: 'template-gym',
            userId,
            title: 'Gym',
            description: null,
            ...SERIALIZED_EVENT_TIMES,
            frequency: 'daily',
            repeatUntil: SERIALIZED_EVENT_TIMES.endsAt,
            generatedUntil: SERIALIZED_EVENT_TIMES.endsAt,
            revision: 2,
            ...SERIALIZED_TIMESTAMPS,
            tags: ['home'],
          },
        ],
        events: [
          {
            id: 'event-bare',
            userId,
            title: 'Bare',
            description: null,
            ...SERIALIZED_EVENT_TIMES,
            templateId: null,
            templateSlotAt: null,
            ...SERIALIZED_TIMESTAMPS,
            tags: [],
          },
          {
            id: 'event-gym',
            userId,
            title: 'Gym',
            description: 'Legs.',
            ...SERIALIZED_EVENT_TIMES,
            templateId: 'template-gym',
            templateSlotAt: SERIALIZED_EVENT_TIMES.startsAt,
            ...SERIALIZED_TIMESTAMPS,
            tags: ['work'],
          },
        ],
        tags: [
          {
            id: 'tag-home',
            userId,
            label: 'home',
            createdAt: SERIALIZED_TIMESTAMPS.createdAt,
          },
          {
            id: 'tag-work',
            userId,
            label: 'work',
            createdAt: SERIALIZED_TIMESTAMPS.createdAt,
          },
        ],
        notes: [
          {
            id: 'note-bare',
            userId,
            title: 'Bare',
            body: '',
            ...SERIALIZED_TIMESTAMPS,
            ...noRelations,
          },
          {
            id: 'note-plan',
            userId,
            title: 'Plan',
            body: 'Milestones.',
            ...SERIALIZED_TIMESTAMPS,
            tags: ['home', 'work'],
            linkedTaskIds: ['task-bare', 'task-ship'],
            linkedNoteIds: ['note-bare'],
          },
        ],
        tasks: [
          {
            id: 'task-bare',
            userId,
            title: 'Bare',
            description: null,
            dueTo: null,
            status: 'undone',
            ...SERIALIZED_TIMESTAMPS,
            ...noRelations,
          },
          {
            id: 'task-ship',
            userId,
            title: 'Ship',
            description: 'Release it.',
            dueTo: '2026-02-01',
            status: 'inProgress',
            ...SERIALIZED_TIMESTAMPS,
            tags: ['work'],
            linkedTaskIds: ['task-bare'],
            linkedNoteIds: ['note-plan'],
          },
        ],
        expenses: [
          {
            id: 'expense-bare',
            userId,
            amount: 100,
            description: null,
            ...SERIALIZED_TIMESTAMPS,
            tags: [],
          },
          {
            id: 'expense-host',
            userId,
            amount: -2500,
            description: 'Hosting',
            ...SERIALIZED_TIMESTAMPS,
            tags: ['home'],
          },
        ],
        views: [
          {
            id: 'view-bare',
            userId,
            type: 'task',
            title: 'All',
            ...SERIALIZED_TIMESTAMPS,
            tags: [],
          },
          {
            id: 'view-work',
            userId,
            type: 'expense',
            title: 'Work',
            ...SERIALIZED_TIMESTAMPS,
            tags: ['work'],
          },
        ],
      });
    }),
  );

  await suite.test('returns every record once across several pages', () =>
    runWithCleanDatabase(async ({ database }) => {
      const recordsParams = {
        userId: OWNER_ID,
        ownerSuffix: 'own',
        recordCount: MULTI_PAGE_RECORD_COUNT,
      };
      await seedLinkedRecords({ database, ...recordsParams });
      await assertExportMatches(createLinkedRecords(recordsParams));
    }),
  );

  await suite.test('ends the walk when the records exactly fill one page', () =>
    runWithCleanDatabase(async ({ database }) => {
      const recordsParams = {
        userId: OWNER_ID,
        ownerSuffix: 'own',
        recordCount: FULL_PAGE_RECORD_COUNT,
      };
      await seedLinkedRecords({ database, ...recordsParams });
      await assertExportMatches(createLinkedRecords(recordsParams));
    }),
  );

  await suite.test("never returns another user's records", () =>
    runWithCleanDatabase(async ({ database }) => {
      const recordsParams = {
        userId: OWNER_ID,
        ownerSuffix: 'own',
        recordCount: MULTI_PAGE_RECORD_COUNT,
      };
      await seedOtherUser(database);
      await seedLinkedRecords({ database, ...recordsParams });
      await seedLinkedRecords({
        database,
        userId: OTHER_OWNER_ID,
        ownerSuffix: 'foreign',
        recordCount: MULTI_PAGE_RECORD_COUNT,
      });
      await assertExportMatches(createLinkedRecords(recordsParams));

      const foreignCursorPages = await Promise.all(
        COLLECTIONS.map((collection) =>
          readExportPage({
            collection,
            cursor: createRecordId({ collection, position: 0, ownerSuffix: 'foreign' }),
          }),
        ),
      );
      foreignCursorPages.forEach((page) =>
        assert.deepEqual(
          page.records.filter((record) => record.userId !== OWNER_ID),
          [],
        ),
      );
    }),
  );
});
