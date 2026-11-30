import { useMatch } from 'react-router-dom';
import { routes } from '../../../routes';

/**
 * True on `/notes/:noteId`. The pattern alone also matches the static `search` and `new`
 * siblings, so those are ruled out first.
 */
export function useIsNoteDetailsOpen(): boolean {
  const detailsMatch = useMatch(routes.notes.details);
  const searchMatch = useMatch(routes.notes.search);
  const createNoteMatch = useMatch(routes.notes.create);

  const isDetailsPattern = detailsMatch !== null;
  const isStaticSibling = searchMatch !== null || createNoteMatch !== null;

  return isDetailsPattern && !isStaticSibling;
}
