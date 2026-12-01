import { eq, inArray } from 'drizzle-orm';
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
  viewTags,
  views,
} from '../../../database/schema';
import type { ExpenseRecord } from '../../expenses/types';
import type { Note } from '../../notes/types';
import type { Tag } from '../../tags/types';
import type { Task } from '../../tasks/types';
import type { View } from '../../views/types';
import { ExportCollection } from '../types';
import type { ExportPage, ExportPageLoader, ExportPageLoaders } from '../types';
import {
  EXPORT_PAGE_SIZE,
  createPageCondition,
  groupValuesByOwner,
  readOwnedValues,
  resolveNextCursor,
} from './export-page-utils';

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

  const noteIds = noteRows.map((note) => note.id);
  const [tagLabels, linkedTasks, linkedNotes] = await Promise.all([
    database
      .select({ ownerId: noteTags.noteId, value: tags.label })
      .from(noteTags)
      .innerJoin(tags, eq(noteTags.tagId, tags.id))
      .where(inArray(noteTags.noteId, noteIds)),
    database
      .select({ ownerId: noteTasks.noteId, value: noteTasks.taskId })
      .from(noteTasks)
      .where(inArray(noteTasks.noteId, noteIds)),
    database
      .select({ ownerId: noteLinks.noteId, value: noteLinks.linkedNoteId })
      .from(noteLinks)
      .where(inArray(noteLinks.noteId, noteIds)),
  ]);
  const tagsByNote = groupValuesByOwner(tagLabels);
  const taskIdsByNote = groupValuesByOwner(linkedTasks);
  const noteIdsByNote = groupValuesByOwner(linkedNotes);

  return {
    records: noteRows.map((note) => ({
      ...note,
      tags: readOwnedValues({ valuesByOwner: tagsByNote, ownerId: note.id }),
      linkedTaskIds: readOwnedValues({ valuesByOwner: taskIdsByNote, ownerId: note.id }),
      linkedNoteIds: readOwnedValues({ valuesByOwner: noteIdsByNote, ownerId: note.id }),
    })),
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

  const taskIds = taskRows.map((task) => task.id);
  const [tagLabels, linkedTasks, linkedNotes] = await Promise.all([
    database
      .select({ ownerId: taskTags.taskId, value: tags.label })
      .from(taskTags)
      .innerJoin(tags, eq(taskTags.tagId, tags.id))
      .where(inArray(taskTags.taskId, taskIds)),
    database
      .select({ ownerId: taskLinks.taskId, value: taskLinks.linkedTaskId })
      .from(taskLinks)
      .where(inArray(taskLinks.taskId, taskIds)),
    database
      .select({ ownerId: taskNotes.taskId, value: taskNotes.noteId })
      .from(taskNotes)
      .where(inArray(taskNotes.taskId, taskIds)),
  ]);
  const tagsByTask = groupValuesByOwner(tagLabels);
  const taskIdsByTask = groupValuesByOwner(linkedTasks);
  const noteIdsByTask = groupValuesByOwner(linkedNotes);

  return {
    records: taskRows.map((task) => ({
      ...task,
      tags: readOwnedValues({ valuesByOwner: tagsByTask, ownerId: task.id }),
      linkedTaskIds: readOwnedValues({ valuesByOwner: taskIdsByTask, ownerId: task.id }),
      linkedNoteIds: readOwnedValues({ valuesByOwner: noteIdsByTask, ownerId: task.id }),
    })),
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

  const tagLabels = await database
    .select({ ownerId: expenseTags.expenseId, value: tags.label })
    .from(expenseTags)
    .innerJoin(tags, eq(expenseTags.tagId, tags.id))
    .where(
      inArray(
        expenseTags.expenseId,
        expenseRows.map((expense) => expense.id),
      ),
    );
  const tagsByExpense = groupValuesByOwner(tagLabels);

  return {
    records: expenseRows.map((expense) => ({
      ...expense,
      tags: readOwnedValues({ valuesByOwner: tagsByExpense, ownerId: expense.id }),
    })),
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
