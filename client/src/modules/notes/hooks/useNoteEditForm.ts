import { useCallback, useMemo, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { parseTagsText } from '../../../common/tags/tags-text';
import { NO_NOTE_FORM_FEEDBACK, toNoteFormFeedback } from '../api/note-form-feedback';
import { notesClientModule } from '../api/notes-client';
import { createNoteEditDraft, hasNoteDraftChanges, toNoteInput } from '../views/note-draft';
import { NoteFormState } from '../types';
import type {
  NoteDraft,
  NoteEditFormModel,
  NoteFormFeedback,
  UseNoteEditFormParams,
} from '../types';

/**
 * Owns the always-editable note form. The draft starts as the saved note; remount it (keyed on
 * the saved version) to pick up a new saved note, so a save never fights with what is typed.
 */
export function useNoteEditForm({ note, onSaved }: UseNoteEditFormParams): NoteEditFormModel {
  const notesClient = useModuleClient(notesClientModule);
  const [draft, setDraft] = useState<NoteDraft>(() => createNoteEditDraft(note));
  const [feedback, setFeedback] = useState<NoteFormFeedback>(NO_NOTE_FORM_FEEDBACK);
  const [state, setState] = useState(NoteFormState.Ready);
  const tags = useMemo(() => parseTagsText(draft.tagsText), [draft.tagsText]);
  const isDirty = useMemo(() => hasNoteDraftChanges({ draft, note }), [draft, note]);

  const updateDraft = useCallback((changes: Partial<NoteDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFeedback(NO_NOTE_FORM_FEEDBACK);
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    setState(NoteFormState.Submitting);
    setFeedback(NO_NOTE_FORM_FEEDBACK);
    const updateResult = await notesClient.update({
      id: note.id,
      input: toNoteInput({ draft, note }),
    });
    setState(NoteFormState.Ready);

    if (updateResult.ok) {
      onSaved(updateResult.value);
      return;
    }

    setFeedback(toNoteFormFeedback(updateResult.error));
  }, [draft, note, notesClient, onSaved]);

  return { draft, feedback, isDirty, state, submit, tags, updateDraft };
}
