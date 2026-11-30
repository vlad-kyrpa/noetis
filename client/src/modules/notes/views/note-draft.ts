import { formatTagsText, parseTagsText } from '../../../common/tags/tags-text';
import type {
  CreateNoteDraftParams,
  CreateNoteInputParams,
  Note,
  NoteDraft,
  NoteDraftParams,
  NoteInput,
} from '../types';

const EMPTY_FIELD = '';

/** Seeds an empty note, with the tags of the view it is created from. */
export const createNewNoteDraft = ({ defaults }: CreateNoteDraftParams): NoteDraft => ({
  body: EMPTY_FIELD,
  tagsText: formatTagsText(defaults.tags),
  title: EMPTY_FIELD,
});

/** Seeds the editable fields from the saved note. */
export const createNoteEditDraft = (note: Note): NoteDraft => ({
  body: note.body,
  tagsText: formatTagsText(note.tags),
  title: note.title,
});

/** Builds a new note from the form. New notes start without links; those come later. */
export const toCreateNoteInput = ({ draft }: CreateNoteInputParams): NoteInput => ({
  body: draft.body,
  linkedNoteIds: [],
  linkedTaskIds: [],
  tags: parseTagsText(draft.tagsText),
  title: draft.title.trim(),
});

/**
 * Builds the full replacement `PUT /notes/:id` expects. Links the editor does not show are
 * carried over, so saving never drops them. The body is kept as typed, whitespace included.
 */
export const toNoteInput = ({ draft, note }: NoteDraftParams): NoteInput => ({
  ...toCreateNoteInput({ draft }),
  linkedNoteIds: note.linkedNoteIds,
  linkedTaskIds: note.linkedTaskIds,
});

// Tags are a set (the backend keeps no order), so they are compared sorted.
const toTagSetKey = (tags: readonly string[]): string => formatTagsText([...tags].sort());

/**
 * Compares what would be saved with what is saved, so title whitespace, tag letter case and
 * tag order never count as a change.
 */
export const hasNoteDraftChanges = ({ draft, note }: NoteDraftParams): boolean => {
  const { body, tags, title } = toNoteInput({ draft, note });
  const hasTitleChanged = title !== note.title;
  const hasBodyChanged = body !== note.body;
  const haveTagsChanged = toTagSetKey(tags) !== toTagSetKey(note.tags);

  return hasTitleChanged || hasBodyChanged || haveTagsChanged;
};
