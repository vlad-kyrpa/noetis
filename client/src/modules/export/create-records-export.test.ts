import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { setImmediate as waitForPendingWork } from 'node:timers/promises';
import { ApiFailureKind } from '../../common/api/types';
import type { ApiFailure } from '../../common/api/types';
import { fail, ok } from '../../common/result/result';
import { createRecordsExport } from './create-records-export';
import { ExportCollection } from './types';
import type { ExportClient, ExportPage, ListExportPageParams } from './types';

const EXPORTED_AT = '2026-12-29T10:00:00.000Z';
const OFFLINE: ApiFailure = { kind: ApiFailureKind.Network };

type ScriptedPages = Readonly<Record<ExportCollection, readonly (readonly unknown[])[]>>;

const SCRIPTED_PAGES: ScriptedPages = {
  [ExportCollection.Notes]: [
    [{ id: 'note-1', tags: ['work'], extra: { nested: true } }],
    [{ id: 'note-2', body: null }],
    [{ id: 'note-3' }],
  ],
  [ExportCollection.Tasks]: [[{ id: 'task-1' }], [{ id: 'task-2' }]],
  [ExportCollection.Expenses]: [[{ id: 'expense-1', amount: -2500 }]],
  [ExportCollection.Views]: [[]],
  [ExportCollection.Tags]: [[{ id: 'tag-1', label: 'work' }]],
  [ExportCollection.Events]: [[{ id: 'event-1' }], [{ id: 'event-2' }]],
  [ExportCollection.EventTemplates]: [[{ id: 'template-1' }]],
};

interface FakeExportClient {
  readonly client: ExportClient;
  readonly requestedPages: readonly ListExportPageParams[];
  readonly unansweredCountsAtStart: readonly number[];
}

// Serves the scripted pages late, so overlapping requests would be observed.
const createFakeExportClient = (failingPage?: ListExportPageParams): FakeExportClient => {
  const requestedPages: ListExportPageParams[] = [];
  const unansweredCountsAtStart: number[] = [];
  const pendingRequests = new Set<ListExportPageParams>();

  // Records the request, then answers with its page or the configured failure.
  const list: ExportClient['list'] = async ({ collection, cursor }) => {
    const requestedPage = { collection, cursor };
    unansweredCountsAtStart.push(pendingRequests.size);
    requestedPages.push(requestedPage);
    pendingRequests.add(requestedPage);
    await waitForPendingWork();
    pendingRequests.delete(requestedPage);

    if (failingPage?.collection === collection && failingPage.cursor === cursor) {
      return fail(OFFLINE);
    }

    const pageIndex = Number(cursor ?? 0);
    const nextPageIndex = pageIndex + 1;
    const exportPage: ExportPage = {
      records: SCRIPTED_PAGES[collection][pageIndex] ?? [],
      nextCursor: nextPageIndex < SCRIPTED_PAGES[collection].length ? String(nextPageIndex) : null,
    };

    return ok(exportPage);
  };

  return { client: { list }, requestedPages, unansweredCountsAtStart };
};

const ALL_REQUESTED_PAGES: readonly ListExportPageParams[] = [
  { collection: ExportCollection.Notes, cursor: undefined },
  { collection: ExportCollection.Notes, cursor: '1' },
  { collection: ExportCollection.Notes, cursor: '2' },
  { collection: ExportCollection.Tasks, cursor: undefined },
  { collection: ExportCollection.Tasks, cursor: '1' },
  { collection: ExportCollection.Expenses, cursor: undefined },
  { collection: ExportCollection.Views, cursor: undefined },
  { collection: ExportCollection.Tags, cursor: undefined },
  { collection: ExportCollection.Events, cursor: undefined },
  { collection: ExportCollection.Events, cursor: '1' },
  { collection: ExportCollection.EventTemplates, cursor: undefined },
];

const FIRST_PAGE_INDEX = 0;
const LATER_PAGE_INDEX = 4;
const MIDWAY_FIRST_PAGE_INDEX = 5;
const LAST_PAGE_INDEX = ALL_REQUESTED_PAGES.length - 1;
const FAILING_PAGE_INDEXES = [
  FIRST_PAGE_INDEX,
  LATER_PAGE_INDEX,
  MIDWAY_FIRST_PAGE_INDEX,
  LAST_PAGE_INDEX,
];

/** A backup must hold every page of every collection, unaltered and in server order. */
test('createRecordsExport joins the pages of every collection and keeps records as sent', async () => {
  const { client, requestedPages } = createFakeExportClient();
  const exportResult = await createRecordsExport({ client, exportedAt: EXPORTED_AT });

  assert.deepEqual(requestedPages, ALL_REQUESTED_PAGES);
  assert.deepEqual(
    exportResult,
    ok({
      exportedAt: EXPORTED_AT,
      notes: SCRIPTED_PAGES.notes.flat(),
      tasks: SCRIPTED_PAGES.tasks.flat(),
      expenses: SCRIPTED_PAGES.expenses.flat(),
      views: [],
      tags: SCRIPTED_PAGES.tags.flat(),
      events: SCRIPTED_PAGES.events.flat(),
      eventTemplates: SCRIPTED_PAGES.eventTemplates.flat(),
    }),
  );
  assert.ok(exportResult.ok);
  assert.equal(exportResult.value.notes[0], SCRIPTED_PAGES.notes[0]?.[0]);
});

/** Parallel requests would spend the Worker's free-plan limits all at once. */
test('createRecordsExport keeps only one request in flight', async () => {
  const { client, unansweredCountsAtStart } = createFakeExportClient();
  await createRecordsExport({ client, exportedAt: EXPORTED_AT });

  assert.deepEqual(
    unansweredCountsAtStart,
    ALL_REQUESTED_PAGES.map(() => 0),
  );
});

/** A partial backup looks complete to its owner, so any failed page must abort the export. */
test('createRecordsExport returns the failure and requests nothing further', async () => {
  await Promise.all(
    FAILING_PAGE_INDEXES.map(async (failingIndex) => {
      const { client, requestedPages } = createFakeExportClient(ALL_REQUESTED_PAGES[failingIndex]);
      const exportResult = await createRecordsExport({ client, exportedAt: EXPORTED_AT });

      assert.deepEqual(exportResult, fail(OFFLINE));
      assert.deepEqual(requestedPages, ALL_REQUESTED_PAGES.slice(0, failingIndex + 1));
    }),
  );
});
