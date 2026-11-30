import type { BuiltInViewLink } from '../../views/types';
import { NoteBuiltInViewId } from '../types';
import type { NoteListQuery } from '../types';

export const ALL_NOTES_VIEW: BuiltInViewLink = { id: NoteBuiltInViewId.All, label: 'All notes' };

// The hardcoded views that always lead the notes views list, in display order.
export const ORDERED_NOTE_BUILT_IN_VIEWS: readonly BuiltInViewLink[] = [ALL_NOTES_VIEW];

const NOTE_BUILT_IN_VIEW_IDS: ReadonlySet<string> = new Set(Object.values(NoteBuiltInViewId));

/** Tells a reserved built-in route id apart from a saved view's UUID. */
export const isNoteBuiltInViewId = (viewId: string): viewId is NoteBuiltInViewId =>
  NOTE_BUILT_IN_VIEW_IDS.has(viewId);

/** What one open view asks the backend for: All has no filter, a saved view sends its id. */
export const toViewNoteListQuery = (viewId: string): NoteListQuery =>
  isNoteBuiltInViewId(viewId) ? {} : { viewId };
