import { generatePath, matchPath } from 'react-router-dom';
import { routes } from '../../../routes';
import type { NoteId } from '../types';

/** Builds the route of one note view; the built-in id and custom UUIDs share the same segment. */
export const createNoteViewPath = (viewId: string): string =>
  generatePath(routes.notes.list, { viewId });

/** Builds the route of one note's details page. */
export const createNoteDetailsPath = (noteId: NoteId): string =>
  generatePath(routes.notes.details, { noteId });

/** Reads the open view's id from a notes pathname; `views/new` is not a view. */
export const matchNoteViewId = (pathname: string): string | null =>
  matchPath(routes.notes.createView, pathname) === null
    ? (matchPath(routes.notes.list, pathname)?.params.viewId ?? null)
    : null;

/** Builds the route of one saved view's edit form. */
export const createNoteViewEditPath = (viewId: string): string =>
  generatePath(routes.notes.editView, { viewId });
