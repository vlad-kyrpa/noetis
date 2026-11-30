import type { Note } from '../../types';

export interface NoteEditorProps {
  // Where the back link goes: the list the note was opened from.
  readonly backTo: string;
  readonly onSaved: (note: Note) => void;
  // The saved version; remount the editor (key on `updatedAt`) when it changes.
  readonly note: Note;
}
