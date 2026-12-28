import { eq, inArray } from 'drizzle-orm';
import { tags, taskLinks, taskNotes, taskTags } from '../../../database/schema';
import type { Database } from '../../Database';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import type { Task } from '../types';

/** Names the stored tasks to complete; at most 100, the D1 limit of bound parameters. */
export interface AttachTaskRelationsParams<TRow> {
  readonly database: Database;
  readonly rows: readonly TRow[];
}

/** Adds the documented relation fields to stored tasks in three queries, whatever their count. */
export const attachTaskRelations = async <TRow extends { readonly id: string }>({
  database,
  rows,
}: AttachTaskRelationsParams<TRow>): Promise<
  readonly (TRow & Pick<Task, 'tags' | 'linkedTaskIds' | 'linkedNoteIds'>)[]
> => {
  if (rows.length === 0) return [];
  const taskIds = rows.map((task) => task.id);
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

  return rows.map((task) => ({
    ...task,
    tags: readOwnedValues({ valuesByOwner: tagsByTask, ownerId: task.id }),
    linkedTaskIds: readOwnedValues({ valuesByOwner: taskIdsByTask, ownerId: task.id }),
    linkedNoteIds: readOwnedValues({ valuesByOwner: noteIdsByTask, ownerId: task.id }),
  }));
};
