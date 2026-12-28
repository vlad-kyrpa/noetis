import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import {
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

/** The public names of every exportable collection, kept independent of the export module. */
const COLLECTIONS = ['notes', 'tasks', 'expenses', 'views', 'tags'] as const;
/** One public collection name. */
type Collection = (typeof COLLECTIONS)[number];

const OWNER_ID = 'e2e-test-user';
const OTHER_OWNER_ID = 'e2e-other-user';
/** Enough records to need three pages of the current page size. */
const MULTI_PAGE_RECORD_COUNT = 120;
/** Exactly the current page size, where an off-by-one in ending the walk would show. */
const FULL_PAGE_RECORD_COUNT = 50;
/** Stops a cursor that never ends from hanging the test run. */
const MAX_REQUESTS_PER_WALK = 10;
/** D1 rejects a query binding more parameters than this. */
const MAX_BOUND_PARAMETERS = 100;

const CREATED_AT = new Date('2026-01-02T03:04:05.000Z');
const UPDATED_AT = new Date('2026-01-03T04:05:06.000Z');
const TIMESTAMPS = { createdAt: CREATED_AT, updatedAt: UPDATED_AT };
const SERIALIZED_TIMESTAMPS = {
  createdAt: CREATED_AT.toISOString(),
  updatedAt: UPDATED_AT.toISOString(),
};

/** Lists the relation arrays whose order the API does not promise. */
const RELATION_FIELDS: readonly string[] = ['tags', 'linkedTaskIds', 'linkedNoteIds'];

/** Describes an exported record as far as these tests inspect it. */
interface ExportedRecord {
  readonly id: string;
  readonly [field: string]: unknown;
}

/** Describes the public response of one export request. */
interface ExportResponseBody {
  readonly ok: boolean;
  readonly value: {
    readonly records: readonly ExportedRecord[];
    readonly nextCursor: string | null;
  };
}

/** Holds the one expensive Worker/D1 harness shared by this module's sequential API cases. */
const testState: { context: ApiTestContext | null } = { context: null };
/** Returns the started module harness or reports an invalid test lifecycle. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) {
    throw new Error('Export test context was not started');
  }
  return testState.context;
};
/** Starts and migrates the Worker once before this module's test cases run. */
before(async (): Promise<void> => {
  testState.context = await createApiTestContext();
});
/** Stops the shared Worker only after every module test has completed. */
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

/** Identifies one page request of a collection. */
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

/** Tracks how far a walk through one collection has come. */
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

/** Names the rows to store and how one chunk of them is inserted. */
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

/** Describes one user's generated records. */
interface LinkedRecordsParams {
  readonly userId: string;
  /** Ends every identifier, so two users' identifiers alternate in sort order. */
  readonly ownerSuffix: string;
  readonly recordCount: number;
}

/** Locates one generated record within its collection. */
interface RecordPosition {
  readonly collection: Collection;
  readonly position: number;
}

/** Adds the owner, whose suffix keeps two users' identifiers apart. */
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
  };
};

/** Adds the database the generated records are stored in. */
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
    // Stored first, because the links below refer to these tags.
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
    // Stored first, because the links below refer to these notes.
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
    // Stored first, because the links below refer to these tasks.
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
    // Stored first, because the links below refer to these expenses.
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
    // Stored first, because the links below refer to these views.
    insertChunk: (chunk) => database.insert(views).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    // Links notes to tags, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(noteTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      taskId: resolveRecordId({ collection: 'tasks', position }),
    })),
    // Links notes to tasks, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(noteTasks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      noteId: resolveRecordId({ collection: 'notes', position }),
      linkedNoteId: resolveRecordId({ collection: 'notes', position: position + 1 }),
    })),
    // Links notes to other notes, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(noteLinks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    // Links tasks to tags, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(taskTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      linkedTaskId: resolveRecordId({ collection: 'tasks', position: position + 1 }),
    })),
    // Links tasks to other tasks, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(taskLinks).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      taskId: resolveRecordId({ collection: 'tasks', position }),
      noteId: resolveRecordId({ collection: 'notes', position }),
    })),
    // Links tasks to notes, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(taskNotes).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      expenseId: resolveRecordId({ collection: 'expenses', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    // Links expenses to tags, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(expenseTags).values(chunk),
  });
  await insertInChunks({
    rows: positions.map((position) => ({
      viewId: resolveRecordId({ collection: 'views', position }),
      tagId: resolveRecordId({ collection: 'tags', position }),
    })),
    // Links views to tags, so the export has to page these rows too.
    insertChunk: (chunk) => database.insert(viewTags).values(chunk),
  });
};

/** Walks every collection and requires exactly the expected records, each appearing once. */
const assertExportMatches = async (
  expectedRecords: Readonly<Record<Collection, readonly ExportedRecord[]>>,
): Promise<void> => {
  // Sequential like the real client, so a failure names one collection.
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
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 401]);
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

      // A cursor is caller-controlled, so naming a foreign record must not widen the scope.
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
