import type { HttpQuery } from '../../../common/api/types';
import type { NoteListQuery } from '../types';

// Tag labels cannot contain commas (the search syntax rejects them), so joining is lossless.
const TAG_QUERY_SEPARATOR = ',';

/** Serializes a note list query to scalar query values; absent fields are left out. */
export const toNoteHttpQuery = ({ tags, text, viewId }: NoteListQuery): HttpQuery => ({
  tags: tags === undefined || tags.length === 0 ? undefined : tags.join(TAG_QUERY_SEPARATOR),
  text,
  viewId,
});
