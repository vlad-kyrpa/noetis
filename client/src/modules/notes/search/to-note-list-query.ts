import type { SearchQuery } from '../../../common/search/types';
import type { MergeNoteListQueriesParams, NoteListQuery } from '../types';

/** Maps a parsed search to note filters: text matches the title or body, tags must all be present. */
export const toSearchNoteListQuery = ({ tags, text }: SearchQuery): NoteListQuery => ({
  ...(text === null ? {} : { text }),
  ...(tags.length === 0 ? {} : { tags }),
});

/**
 * Narrows a view by a search: the view contributes its id, the search its text and tags, and
 * the backend ANDs them all.
 */
export const mergeNoteListQueries = ({
  search,
  view,
}: MergeNoteListQueriesParams): NoteListQuery => (search === null ? view : { ...view, ...search });
