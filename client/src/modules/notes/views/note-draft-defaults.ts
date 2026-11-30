import type { NoteDraftDefaults, ResolveNoteDraftDefaultsParams } from '../types';
import { matchNoteViewId } from './note-path';

// Only used to split a same-app path into pathname and query; never requested.
const PARSING_ORIGIN = 'https://app.invalid';
const NO_DRAFT_DEFAULTS: NoteDraftDefaults = { tags: [] };

/**
 * Prefills a new note from the list it was created from, so it shows up there: a saved view adds
 * its tags. All notes, search and no origin add nothing.
 */
export const resolveNoteDraftDefaults = ({
  returnTo,
  views,
}: ResolveNoteDraftDefaultsParams): NoteDraftDefaults => {
  if (returnTo === null) {
    return NO_DRAFT_DEFAULTS;
  }

  const viewId = matchNoteViewId(new URL(returnTo, PARSING_ORIGIN).pathname);
  const savedView = views.find((view) => view.id === viewId);

  return savedView === undefined ? NO_DRAFT_DEFAULTS : { tags: savedView.tags };
};
