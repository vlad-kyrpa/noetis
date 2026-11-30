import { useOutletContext } from 'react-router-dom';
import type { NotesOutletContext } from '../types';

/** Typed access to what the notes shell shares with its panels (views, search, reload). */
export function useNotesOutletContext(): NotesOutletContext {
  return useOutletContext<NotesOutletContext>();
}
