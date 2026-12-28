import { eq, inArray } from 'drizzle-orm';
import { expenses, notes, tags, tasks, viewTags, views } from '../../../database/schema';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import { attachExpenseTags } from '../../expenses/services/attach-expense-tags';
import type { ExpenseRecord } from '../../expenses/types';
import { attachNoteRelations } from '../../notes/services/attach-note-relations';
import type { Note } from '../../notes/types';
import type { Tag } from '../../tags/types';
import { attachTaskRelations } from '../../tasks/services/attach-task-relations';
import type { Task } from '../../tasks/types';
import type { View } from '../../views/types';
import { ExportCollection } from '../types';
import type { ExportPage, ExportPageLoader, ExportPageLoaders } from '../types';
import { EXPORT_PAGE_SIZE, createPageCondition, resolveNextCursor } from './export-page-utils';

/** Answers past the last record without spending queries on relations of nothing. */
const EMPTY_EXPORT_PAGE: ExportPage<never> = { records: [], nextCursor: null };

/** Exports notes with their relations in four queries per page. */
const loadNotesPage: ExportPageLoader<Note> = async ({ database, userId, cursor }) => {
  const noteRows = await database
    .select()
    .from(notes)
    .where(createPageCondition({ idColumn: notes.id, userIdColumn: notes.userId, userId, cursor }))
    .orderBy(notes.id)
    .limit(EXPORT_PAGE_SIZE);
  if (noteRows.length === 0) return EMPTY_EXPORT_PAGE;

  return {
    records: await attachNoteRelations({ database, rows: noteRows }),
    nextCursor: resolveNextCursor(noteRows),
  };
};

/** Exports tasks with their relations in four queries per page. */
const loadTasksPage: ExportPageLoader<Task> = async ({ database, userId, cursor }) => {
  const taskRows = await database
    .select()
    .from(tasks)
    .where(createPageCondition({ idColumn: tasks.id, userIdColumn: tasks.userId, userId, cursor }))
    .orderBy(tasks.id)
    .limit(EXPORT_PAGE_SIZE);
  if (taskRows.length === 0) return EMPTY_EXPORT_PAGE;

  return {
    records: await attachTaskRelations({ database, rows: taskRows }),
    nextCursor: resolveNextCursor(taskRows),
  };
};

/** Exports expenses with their tag labels in two queries per page. */
const loadExpensesPage: ExportPageLoader<ExpenseRecord> = async ({ database, userId, cursor }) => {
  const expenseRows = await database
    .select()
    .from(expenses)
    .where(
      createPageCondition({
        idColumn: expenses.id,
        userIdColumn: expenses.userId,
        userId,
        cursor,
      }),
    )
    .orderBy(expenses.id)
    .limit(EXPORT_PAGE_SIZE);
  if (expenseRows.length === 0) return EMPTY_EXPORT_PAGE;

  return {
    records: await attachExpenseTags({ database, rows: expenseRows }),
    nextCursor: resolveNextCursor(expenseRows),
  };
};

/** Exports saved views with their tag labels in two queries per page. */
const loadViewsPage: ExportPageLoader<View> = async ({ database, userId, cursor }) => {
  const viewRows = await database
    .select()
    .from(views)
    .where(createPageCondition({ idColumn: views.id, userIdColumn: views.userId, userId, cursor }))
    .orderBy(views.id)
    .limit(EXPORT_PAGE_SIZE);
  if (viewRows.length === 0) return EMPTY_EXPORT_PAGE;

  const tagLabels = await database
    .select({ ownerId: viewTags.viewId, value: tags.label })
    .from(viewTags)
    .innerJoin(tags, eq(viewTags.tagId, tags.id))
    .where(
      inArray(
        viewTags.viewId,
        viewRows.map((view) => view.id),
      ),
    );
  const tagsByView = groupValuesByOwner(tagLabels);

  return {
    records: viewRows.map((view) => ({
      ...view,
      tags: readOwnedValues({ valuesByOwner: tagsByView, ownerId: view.id }),
    })),
    nextCursor: resolveNextCursor(viewRows),
  };
};

/** Exports tags in one query per page, since they carry no relations of their own. */
const loadTagsPage: ExportPageLoader<Tag> = async ({ database, userId, cursor }) => {
  const tagRows = await database
    .select()
    .from(tags)
    .where(createPageCondition({ idColumn: tags.id, userIdColumn: tags.userId, userId, cursor }))
    .orderBy(tags.id)
    .limit(EXPORT_PAGE_SIZE);
  return { records: tagRows, nextCursor: resolveNextCursor(tagRows) };
};

/** Selects the page loader for each collection; the record type forces every one to exist. */
export const EXPORT_COLLECTION_TO_PAGE_LOADER: ExportPageLoaders = {
  [ExportCollection.Notes]: loadNotesPage,
  [ExportCollection.Tasks]: loadTasksPage,
  [ExportCollection.Expenses]: loadExpensesPage,
  [ExportCollection.Views]: loadViewsPage,
  [ExportCollection.Tags]: loadTagsPage,
};
