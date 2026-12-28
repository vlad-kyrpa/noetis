import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import {
  expenseTags,
  expenses,
  noteTags,
  notes,
  tags,
  taskTags,
  tasks,
  viewTags,
  views,
} from '../../database/schema';
import { createApiTestContext, type ApiTestContext } from '../api-test-context';
import { seedOtherUser } from '../fixtures';

/** The page size the list endpoints promise. */
const PAGE_SIZE = 50;
/** Spans three pages, the last one partial. */
const RECORD_COUNT = 120;
/** Rows per insert, so no statement exceeds the 100 bound parameters D1 allows. */
const SEED_CHUNK_SIZE = 10;
/** Records sharing one timestamp, more than a page so ties cross page boundaries. */
const TIE_GROUP_SIZE = 70;
const BASE_TIME = Date.parse('2026-11-01T00:00:00.000Z');
const OWNER_ID = 'e2e-test-user';
const FOREIGN_ID = 'e2e-other-user';

/** The collections whose lists are paged. */
const ListArea = { Tasks: 'tasks', Notes: 'notes', Expenses: 'expenses' } as const;
type ListArea = (typeof ListArea)[keyof typeof ListArea];

/** One record to store; the sort time becomes both timestamps unless the list ignores one. */
interface SeedRecord {
  readonly id: string;
  readonly userId: string;
  readonly text: string;
  readonly sortTime: number;
}

/** The parts of a listed record the pagination checks read. */
interface ListedRecord {
  readonly id: string;
  readonly userId: string;
  readonly tags: readonly string[];
}

/** One decoded list response. */
interface ListPage {
  readonly records: readonly ListedRecord[];
  readonly nextCursor: string | null;
}

/** Holds the one Worker/D1 harness shared by these sequential cases. */
const testState: { context: ApiTestContext | null } = { context: null };

/** Returns the started harness or fails clearly if the lifecycle hooks are misconfigured. */
const getContext = (): ApiTestContext => {
  if (testState.context === null) throw new Error('Pagination test context was not started');
  return testState.context;
};

/** Starts and migrates the Worker once before this module's tests run. */
before(async (): Promise<void> => {
  testState.context = await createApiTestContext();
});

/** Stops the shared Worker after every case has completed. */
after(async (): Promise<void> => {
  await testState.context?.close();
});

/** Splits rows into insert-sized groups. */
const splitIntoChunks = <T>(rows: readonly T[]): readonly (readonly T[])[] =>
  Array.from({ length: Math.ceil(rows.length / SEED_CHUNK_SIZE) }, (_, index) =>
    rows.slice(index * SEED_CHUNK_SIZE, (index + 1) * SEED_CHUNK_SIZE),
  );

/** Names the rows to store and how one group of them is inserted. */
interface InsertInChunksParams<T> {
  readonly rows: readonly T[];
  readonly insert: (rows: T[]) => PromiseLike<unknown>;
}

/** Runs inserts one after another, keeping the local database free of write contention. */
const insertInChunks = async <T>(params: InsertInChunksParams<T>): Promise<void> => {
  await splitIntoChunks(params.rows).reduce<Promise<unknown>>(
    (previous, group) => previous.then(() => params.insert([...group])),
    Promise.resolve(),
  );
};

/** Describes the records one area should hold. */
interface SeedAreaParams {
  readonly context: ApiTestContext;
  readonly records: readonly SeedRecord[];
  readonly taggedIds: readonly string[];
}

/** Stores records of one area together with their tag links. */
const AREA_TO_SEED: Readonly<Record<ListArea, (params: SeedAreaParams) => Promise<void>>> = {
  // Tasks are listed by update time, so that is where the sort time goes.
  [ListArea.Tasks]: async ({ context: { database }, records, taggedIds }) => {
    await insertInChunks({
      rows: records.map(({ id, userId, text, sortTime }) => ({
        id,
        userId,
        title: text,
        status: 'undone' as const,
        createdAt: new Date(BASE_TIME),
        updatedAt: new Date(sortTime),
      })),
      // Stored first, because the links below refer to these tasks.
      insert: (rows) => database.insert(tasks).values(rows),
    });
    await insertInChunks({
      rows: taggedIds.map((taskId) => ({ taskId, tagId: 'tag-even' })),
      // Tags some tasks, so the tag and view filters have something to find.
      insert: (rows) => database.insert(taskTags).values(rows),
    });
  },
  // Notes are listed by update time, so that is where the sort time goes.
  [ListArea.Notes]: async ({ context: { database }, records, taggedIds }) => {
    await insertInChunks({
      rows: records.map(({ id, userId, text, sortTime }) => ({
        id,
        userId,
        title: text,
        body: 'body',
        createdAt: new Date(BASE_TIME),
        updatedAt: new Date(sortTime),
      })),
      // Stored first, because the links below refer to these notes.
      insert: (rows) => database.insert(notes).values(rows),
    });
    await insertInChunks({
      rows: taggedIds.map((noteId) => ({ noteId, tagId: 'tag-even' })),
      // Tags some notes, so the tag and view filters have something to find.
      insert: (rows) => database.insert(noteTags).values(rows),
    });
  },
  // Expenses are listed by creation time, so that is where the sort time goes.
  [ListArea.Expenses]: async ({ context: { database }, records, taggedIds }) => {
    await insertInChunks({
      rows: records.map(({ id, userId, text, sortTime }) => ({
        id,
        userId,
        amount: -100,
        description: text,
        createdAt: new Date(sortTime),
        updatedAt: new Date(BASE_TIME),
      })),
      // Stored first, because the links below refer to these expenses.
      insert: (rows) => database.insert(expenses).values(rows),
    });
    await insertInChunks({
      rows: taggedIds.map((expenseId) => ({ expenseId, tagId: 'tag-even' })),
      // Tags some expenses, so the tag and view filters have something to find.
      insert: (rows) => database.insert(expenseTags).values(rows),
    });
  },
};

/** Maps each area to the saved-view type and text filter its list accepts. */
const AREA_TO_FILTERS = {
  [ListArea.Tasks]: { viewType: 'task', textParameter: 'title' },
  [ListArea.Notes]: { viewType: 'note', textParameter: 'text' },
  [ListArea.Expenses]: { viewType: 'expense', textParameter: 'text' },
} as const;

/** Names a record so that id order is the reverse of insertion order. */
const createRecordId = (index: number): string => `record-${String(index).padStart(3, '0')}`;

/** Owned records with distinct times; higher indexes are newer. */
const createDistinctRecords = (count: number): readonly SeedRecord[] =>
  Array.from({ length: count }, (_, index) => ({
    id: createRecordId(index),
    userId: OWNER_ID,
    text: index % 3 === 0 ? 'needle' : 'hay',
    sortTime: BASE_TIME + index,
  }));

/** The expected list order: newest first, then the greater id. */
const sortIntoListOrder = (records: readonly SeedRecord[]): readonly string[] =>
  [...records]
    .sort((left, right) => right.sortTime - left.sortTime || (left.id < right.id ? 1 : -1))
    .map((record) => record.id);

/** Describes the stored records and the check that reads them. */
interface CheckWithRecordsParams {
  readonly area: ListArea;
  readonly records: readonly SeedRecord[];
  readonly taggedIds?: readonly string[];
  readonly check: (context: ApiTestContext) => Promise<void>;
}

/** Seeds one area with a `even` tag and view, runs a check and restores an empty database. */
const checkWithRecords = async (params: CheckWithRecordsParams): Promise<void> => {
  const { area, check, records, taggedIds = [] } = params;
  const context = getContext();
  const createdAt = new Date(BASE_TIME);
  try {
    await seedOtherUser(context.database);
    await context.database
      .insert(tags)
      .values({ id: 'tag-even', userId: OWNER_ID, label: 'even', createdAt });
    await context.database.insert(views).values({
      id: 'view-even',
      userId: OWNER_ID,
      type: AREA_TO_FILTERS[area].viewType,
      title: 'Even',
      createdAt,
      updatedAt: createdAt,
    });
    await context.database.insert(viewTags).values({ viewId: 'view-even', tagId: 'tag-even' });
    await AREA_TO_SEED[area]({ context, records, taggedIds });
    await check(context);
  } finally {
    await context.reset();
  }
};

/** Identifies one list request. */
interface FetchPageParams {
  readonly context: ApiTestContext;
  readonly area: ListArea;
  readonly query: string;
}

/** Requests one list page. */
const fetchPage = async (params: FetchPageParams): Promise<ListPage> => {
  const response = await params.context.fetch(`/api/${params.area}?${params.query}`);
  assert.equal(response.status, 200);
  return ((await response.json()) as { readonly value: ListPage }).value;
};

/** Adds where a walk through the list starts. */
interface WalkPagesParams extends FetchPageParams {
  readonly cursor?: string;
}

/** Follows cursors until the list ends and returns every page. */
const walkPages = async (params: WalkPagesParams): Promise<readonly ListPage[]> => {
  const search = new URLSearchParams(params.query);
  if (params.cursor !== undefined) search.set('cursor', params.cursor);
  const page = await fetchPage({ ...params, query: search.toString() });
  return page.nextCursor === null
    ? [page]
    : [page, ...(await walkPages({ ...params, cursor: page.nextCursor }))];
};

/** Lists the ids of every page in the order they were returned. */
const collectListedIds = (pages: readonly ListPage[]): readonly string[] =>
  pages.flatMap((page) => page.records.map((record) => record.id));

/** Runs the same paging guarantees against every list. */
Object.values(ListArea).forEach((area) => {
  test(`GET /api/${area} pagination`, async (suite) => {
    await suite.test('walks every page without gaps or repeats, with relations', async () => {
      const records = createDistinctRecords(RECORD_COUNT);
      const taggedIds = records.filter((_, index) => index % 2 === 0).map((record) => record.id);
      await checkWithRecords({
        area,
        records,
        taggedIds,
        // Every page is full except the last, and tags stay with their record.
        check: async (context) => {
          const pages = await walkPages({ context, area, query: '' });
          assert.deepEqual(
            pages.map((page) => page.records.length),
            [PAGE_SIZE, PAGE_SIZE, RECORD_COUNT - 2 * PAGE_SIZE],
          );
          assert.deepEqual(collectListedIds(pages), sortIntoListOrder(records));
          pages
            .flatMap((page) => page.records)
            .forEach((record) =>
              assert.deepEqual(record.tags, taggedIds.includes(record.id) ? ['even'] : []),
            );
        },
      });
    });

    await suite.test('breaks ties of equal timestamps by id', async () => {
      const records = createDistinctRecords(RECORD_COUNT).map((record, index) => ({
        ...record,
        sortTime: BASE_TIME + Math.floor(index / TIE_GROUP_SIZE),
      }));
      await checkWithRecords({
        area,
        records,
        // Order must be stable even when many records share a time.
        check: async (context) => {
          assert.deepEqual(
            collectListedIds(await walkPages({ context, area, query: '' })),
            sortIntoListOrder(records),
          );
        },
      });
    });

    await suite.test('keeps tag, view and text filters across pages', async () => {
      const records = createDistinctRecords(RECORD_COUNT * 2);
      const taggedIds = records.filter((_, index) => index % 2 === 0).map((record) => record.id);
      await checkWithRecords({
        area,
        records,
        taggedIds,
        // Each filter must hold on later pages, not only on the first.
        check: async (context) => {
          const tagged = sortIntoListOrder(
            records.filter((record) => taggedIds.includes(record.id)),
          );
          const needles = records.filter((record) => record.text === 'needle');
          const textQuery = `${AREA_TO_FILTERS[area].textParameter}=NEEDLE`;
          const [byTag, byView, byText] = await Promise.all(
            ['tags=even', 'viewId=view-even', textQuery].map((query) =>
              walkPages({ context, area, query }),
            ),
          );
          assert.ok((byTag?.length ?? 0) > 1);
          assert.ok((byText?.length ?? 0) > 1);
          assert.deepEqual(collectListedIds(byTag ?? []), tagged);
          assert.deepEqual(collectListedIds(byView ?? []), tagged);
          assert.deepEqual(collectListedIds(byText ?? []), sortIntoListOrder(needles));
        },
      });
    });

    await suite.test('offers no further page after exactly one full page', async () => {
      await checkWithRecords({
        area,
        records: createDistinctRecords(PAGE_SIZE),
        // A full last page must not promise another one.
        check: async (context) => {
          const page = await fetchPage({ context, area, query: '' });
          assert.equal(page.records.length, PAGE_SIZE);
          assert.equal(page.nextCursor, null);
        },
      });
    });

    await suite.test("never returns another user's records", async () => {
      const records = createDistinctRecords(RECORD_COUNT).map((record, index) => ({
        ...record,
        userId: index % 2 === 0 ? OWNER_ID : FOREIGN_ID,
      }));
      await checkWithRecords({
        area,
        records,
        // Neither a plain walk nor a crafted cursor may widen the scope.
        check: async (context) => {
          const pages = await walkPages({ context, area, query: '' });
          assert.deepEqual(
            collectListedIds(pages),
            sortIntoListOrder(records.filter((record) => record.userId === OWNER_ID)),
          );
          // A cursor taken before every foreign record still returns only owned ones.
          const newest = btoa(`${BASE_TIME + RECORD_COUNT}:zzz`).replace(/=+$/, '');
          const fromCursor = await walkPages({ context, area, query: '', cursor: newest });
          assert.ok(
            fromCursor.every((page) => page.records.every((record) => record.userId === OWNER_ID)),
          );
        },
      });
    });

    await suite.test('rejects a malformed cursor', async () => {
      const responses = await Promise.all(
        ['cursor=', 'cursor=!!!', `cursor=${btoa('nothing')}`].map((query) =>
          getContext().fetch(`/api/${area}?${query}`),
        ),
      );
      assert.deepEqual(
        responses.map((response) => response.status),
        [400, 400, 400],
      );
    });
  });
});
