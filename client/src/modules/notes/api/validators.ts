import type { HttpValidationIssues } from '../../../common/api/types';
import type { NoteInput } from '../types';

/** Mirrors the backend rule that a note needs a non-blank title, so the request is never sent. */
export const validateNoteInput = ({ title }: NoteInput): HttpValidationIssues =>
  title.trim() === '' ? { title: 'Enter a note title.' } : {};
