import { and, eq, gte, inArray, isNotNull, like, lte, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { notes, taskLinks, taskNotes, taskTags, tasks } from '../../../database/schema';
import type { Database } from '../../Database';
import { collectionDiff } from '../../common/utils/collections';
import {
  LIST_QUERY_LIMIT,
  createCursorCondition,
  createListOrder,
  sliceListPage,
} from '../../common/utils/list-pagination';
import { failure, success } from '../../common/utils/result';
import { hasAllTagsCondition } from '../../tags/services/has-all-tags-condition';
import { resolveRequiredTagIds } from '../../tags/services/required-tag-ids';
import { resolveTags } from '../../tags/services/resolve-tags';
import type { ViewType } from '../../views/types';
import type { Task, TaskInput, TasksService } from '../types';
import { attachTaskRelations } from './attach-task-relations';

/** The saved-view type whose tags may scope a task search. */
const TASK_VIEW_TYPE: ViewType = 'task';
/** Most recently changed tasks come first. */
const TASK_LIST_ORDER = { sortColumn: tasks.updatedAt, idColumn: tasks.id };

/** Replaces the task's tag links after resolving labels to the user's tag records. */
const replaceTags = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly taskId: string;
  readonly labels: readonly string[];
}): Promise<void> => {
  const { database, labels, taskId, userId } = params;
  const [resolved, stored] = await Promise.all([
    resolveTags({ database, userId, labels }),
    database.select({ id: taskTags.tagId }).from(taskTags).where(eq(taskTags.taskId, taskId)),
  ]);
  const changes = collectionDiff({
    current: stored.map((tag) => tag.id),
    desired: resolved.map((tag) => tag.id),
  });
  await Promise.all([
    changes.removed.length === 0
      ? Promise.resolve()
      : database
          .delete(taskTags)
          .where(and(eq(taskTags.taskId, taskId), inArray(taskTags.tagId, changes.removed))),
    ...changes.added.map((tagId) =>
      database.insert(taskTags).values({ taskId, tagId }).onConflictDoNothing(),
    ),
  ]);
};

/** Synchronizes each task relation table using only the requested identifier changes. */
const replaceRelations = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly taskId: string;
  readonly input: TaskInput;
}): Promise<void> => {
  const { database, taskId, input, userId } = params;
  await replaceTags({ database, userId, taskId, labels: input.tags });
  const [storedTasks, storedNotes] = await Promise.all([
    database
      .select({ id: taskLinks.linkedTaskId })
      .from(taskLinks)
      .where(eq(taskLinks.taskId, taskId)),
    database.select({ id: taskNotes.noteId }).from(taskNotes).where(eq(taskNotes.taskId, taskId)),
  ]);
  const [ownedTasks, ownedNotes] = await Promise.all([
    input.linkedTaskIds.length === 0
      ? Promise.resolve([])
      : database
          .select({ id: tasks.id })
          .from(tasks)
          .where(and(eq(tasks.userId, userId), inArray(tasks.id, input.linkedTaskIds))),
    input.linkedNoteIds.length === 0
      ? Promise.resolve([])
      : database
          .select({ id: notes.id })
          .from(notes)
          .where(and(eq(notes.userId, userId), inArray(notes.id, input.linkedNoteIds))),
  ]);
  const taskChanges = collectionDiff({
    current: storedTasks.map((task) => task.id),
    desired: ownedTasks.map((task) => task.id).filter((id) => id !== taskId),
  });
  const noteChanges = collectionDiff({
    current: storedNotes.map((note) => note.id),
    desired: ownedNotes.map((note) => note.id),
  });
  await Promise.all([
    taskChanges.removed.length === 0
      ? Promise.resolve()
      : database
          .delete(taskLinks)
          .where(
            and(eq(taskLinks.taskId, taskId), inArray(taskLinks.linkedTaskId, taskChanges.removed)),
          ),
    noteChanges.removed.length === 0
      ? Promise.resolve()
      : database
          .delete(taskNotes)
          .where(and(eq(taskNotes.taskId, taskId), inArray(taskNotes.noteId, noteChanges.removed))),
  ]);
  await Promise.all([
    ...taskChanges.added.map((linkedTaskId) =>
      database.insert(taskLinks).values({ taskId, linkedTaskId }).onConflictDoNothing(),
    ),
    ...noteChanges.added.map((noteId) =>
      database.insert(taskNotes).values({ taskId, noteId }).onConflictDoNothing(),
    ),
  ]);
};

/** Completes one stored task with its documented relation fields. */
const hydrateTask = async (params: {
  readonly database: Database;
  readonly task: typeof tasks.$inferSelect;
}): Promise<Task> => {
  const [hydrated] = await attachTaskRelations({ database: params.database, rows: [params.task] });
  if (hydrated === undefined) throw new Error('Task relations were not attached');
  return hydrated;
};

/** Maps the `dueTo` filter to its condition: exact day, any defined date, or none. */
const dueToCondition = (dueTo: string | undefined): SQL | undefined => {
  if (dueTo === undefined) return undefined;
  return dueTo === 'defined' ? isNotNull(tasks.dueTo) : eq(tasks.dueTo, dueTo);
};

/** Builds the documented Tasks service on top of the D1 database abstraction. */
export const taskServiceFactory = (params: {
  readonly database: Database;
  readonly userId: string;
}): TasksService => {
  const { database, userId } = params;
  return {
    create: async (input) => {
      const id = crypto.randomUUID();
      const now = new Date();
      await database.insert(tasks).values({
        id,
        userId,
        title: input.title,
        description: input.description,
        dueTo: input.dueTo,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      });
      await replaceRelations({ database, userId, taskId: id, input });
      const task = await database
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .get();
      if (task === undefined) throw new Error('Created task was not found');
      return hydrateTask({ database, task });
    },
    update: async ({ id, input }) => {
      const updated = await database
        .update(tasks)
        .set({
          title: input.title,
          description: input.description,
          dueTo: input.dueTo,
          status: input.status,
          updatedAt: new Date(),
        })
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .returning();
      const task = updated[0];
      if (task === undefined) {
        return failure('Task not found');
      }
      await replaceRelations({ database, userId, taskId: id, input });
      return success(await hydrateTask({ database, task }));
    },
    remove: async (ids) => {
      await database.delete(tasks).where(and(eq(tasks.userId, userId), inArray(tasks.id, ids)));
    },
    get: async (ids) =>
      attachTaskRelations({
        database,
        rows: await database
          .select()
          .from(tasks)
          .where(and(eq(tasks.userId, userId), inArray(tasks.id, ids))),
      }),
    // Reads one bounded page, so a long history never exceeds the query limits.
    find: async ({ cursor, ...filters }) => {
      const requiredTagIds = await resolveRequiredTagIds({
        database,
        directTagIds: filters.tagId === undefined ? [] : [filters.tagId],
        labels: filters.tags,
        userId,
        viewId: filters.viewId,
        viewType: TASK_VIEW_TYPE,
      });
      if (requiredTagIds === null) return { records: [], nextCursor: null };
      // ISO dates compare correctly as strings, so ranges need no date parsing.
      const conditions = [
        eq(tasks.userId, userId),
        hasAllTagsCondition({
          linkRecordColumn: taskTags.taskId,
          linkTable: taskTags,
          linkTagColumn: taskTags.tagId,
          recordIdColumn: tasks.id,
          tagIds: requiredTagIds,
        }),
        filters.title === undefined
          ? undefined
          : like(sql`lower(${tasks.title})`, `%${filters.title.toLowerCase()}%`),
        filters.status === undefined ? undefined : eq(tasks.status, filters.status),
        dueToCondition(filters.dueTo),
        filters.dueFrom === undefined ? undefined : gte(tasks.dueTo, filters.dueFrom),
        filters.dueUntil === undefined ? undefined : lte(tasks.dueTo, filters.dueUntil),
        createCursorCondition({ ...TASK_LIST_ORDER, cursor }),
      ].filter((condition) => condition !== undefined);
      const rows = await database
        .select()
        .from(tasks)
        .where(and(...conditions))
        .orderBy(...createListOrder(TASK_LIST_ORDER))
        .limit(LIST_QUERY_LIMIT);
      const { pageRows, nextCursor } = sliceListPage({
        rows,
        // The cursor must continue from the column the list is ordered by: when the task changed.
        readSortTime: (row) => row.updatedAt,
      });
      return { records: await attachTaskRelations({ database, rows: pageRows }), nextCursor };
    },
    findNoteByTitleAndLink: async ({ taskId, title }) => {
      const [source, note] = await Promise.all([
        database
          .select({ id: tasks.id })
          .from(tasks)
          .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
          .get(),
        database
          .select({ id: notes.id })
          .from(notes)
          .where(and(eq(notes.title, title), eq(notes.userId, userId)))
          .get(),
      ]);
      if (source === undefined || note === undefined) {
        return failure('Task or note not found');
      }
      await database.insert(taskNotes).values({ taskId, noteId: note.id }).onConflictDoNothing();
      return success(note.id);
    },
    findTaskByTitleAndLink: async ({ taskId, title }) => {
      const [source, task] = await Promise.all([
        database
          .select({ id: tasks.id })
          .from(tasks)
          .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
          .get(),
        database
          .select({ id: tasks.id })
          .from(tasks)
          .where(and(eq(tasks.title, title), eq(tasks.userId, userId)))
          .get(),
      ]);
      if (source === undefined || task === undefined || task.id === taskId) {
        return failure('Task not found or self-link requested');
      }
      await database
        .insert(taskLinks)
        .values({ taskId, linkedTaskId: task.id })
        .onConflictDoNothing();
      return success(task.id);
    },
  };
};
