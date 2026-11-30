import { useCallback, useMemo, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { parseTagsText } from '../../../common/tags/tags-text';
import { NO_NOTE_FORM_FEEDBACK, toNoteFormFeedback } from '../api/note-form-feedback';
import { notesClientModule } from '../api/notes-client';
import { createNewNoteDraft, toCreateNoteInput } from '../views/note-draft';
import { NoteFormState } from '../types';
import type { NoteDraft, NoteFormFeedback, NoteFormModel, UseCreateNoteFormParams } from '../types';

/**
 * Owns the create note form: the typed fields, the saved form of the tags, feedback, and submit.
 * New notes start with the tags of the view they were created from.
 */
export function useCreateNoteForm({ defaults, onCreated }: UseCreateNoteFormParams): NoteFormModel {
  const notesClient = useModuleClient(notesClientModule);
  const [draft, setDraft] = useState<NoteDraft>(() => createNewNoteDraft({ defaults }));
  const [feedback, setFeedback] = useState<NoteFormFeedback>(NO_NOTE_FORM_FEEDBACK);
  const [state, setState] = useState(NoteFormState.Ready);
  const tags = useMemo(() => parseTagsText(draft.tagsText), [draft.tagsText]);

  const updateDraft = useCallback((changes: Partial<NoteDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFeedback(NO_NOTE_FORM_FEEDBACK);
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    setState(NoteFormState.Submitting);
    setFeedback(NO_NOTE_FORM_FEEDBACK);
    const createResult = await notesClient.create(toCreateNoteInput({ draft }));
    setState(NoteFormState.Ready);

    if (createResult.ok) {
      onCreated(createResult.value);
      return;
    }

    setFeedback(toNoteFormFeedback(createResult.error));
  }, [draft, notesClient, onCreated]);

  return { draft, feedback, state, submit, tags, updateDraft };
}
