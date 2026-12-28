import { eq, inArray } from 'drizzle-orm';
import { noteLinks, noteTags, noteTasks, tags } from '../../../database/schema';
import type { Database } from '../../Database';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import type { NoteSummary } from '../types';

/** Names the stored notes to complete; at most 100, the D1 limit of bound parameters. */
export interface AttachNoteRelationsParams<TRow> {
  readonly database: Database;
  readonly rows: readonly TRow[];
}

/**
 * Adds the relation fields shared by complete notes and collection summaries, in three queries
 * whatever the number of notes.
 */
export const attachNoteRelations = async <TRow extends { readonly id: string }>({
  database,
  rows,
}: AttachNoteRelationsParams<TRow>): Promise<
  readonly (TRow & Pick<NoteSummary, 'tags' | 'linkedTaskIds' | 'linkedNoteIds'>)[]
> => {
  if (rows.length === 0) return [];
  const noteIds = rows.map((note) => note.id);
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

  return rows.map((note) => ({
    ...note,
    tags: readOwnedValues({ valuesByOwner: tagsByNote, ownerId: note.id }),
    linkedTaskIds: readOwnedValues({ valuesByOwner: taskIdsByNote, ownerId: note.id }),
    linkedNoteIds: readOwnedValues({ valuesByOwner: noteIdsByNote, ownerId: note.id }),
  }));
};
