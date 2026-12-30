import { useCallback, useMemo, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useRegional } from '../../../common/regional/useRegional';
import { NO_EVENT_FORM_FEEDBACK, toEventFormFeedback } from '../api/event-form-feedback';
import { eventsClientModule } from '../api/events-client';
import { EventEditorPrompt } from '../types';
import type { EventDraft, EventEditorModel, EventScope, UseEventEditorParams } from '../types';
import {
  createEventDraft,
  hasEventDraftChanges,
  listSaveScopes,
  resolveEarliestRepeatStart,
  toEventInput,
  toEventUpdate,
} from '../views/event-draft';
import { planEventSave } from '../views/event-save-plan';

/**
 * Owns the form of a saved event, its save and delete, and the question asked before them.
 * A failure keeps what was typed.
 */
export function useEventEditor({
  event,
  onRemoved,
  onSaved,
}: UseEventEditorParams): EventEditorModel {
  const eventsClient = useModuleClient(eventsClientModule);
  const { clock, settings } = useRegional();
  const { timeZone } = settings;
  const [draft, setDraft] = useState(() => createEventDraft({ event, timeZone }));
  const [feedback, setFeedback] = useState(NO_EVENT_FORM_FEEDBACK);
  const [prompt, setPrompt] = useState<EventEditorPrompt | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const isDirty = useMemo(
    () => hasEventDraftChanges({ draft, event, timeZone }),
    [draft, event, timeZone],
  );
  const saveScopes = useMemo(
    () => listSaveScopes({ draft, event, timeZone }),
    [draft, event, timeZone],
  );

  const updateDraft = useCallback((changes: Partial<EventDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFeedback(NO_EVENT_FORM_FEEDBACK);
    setPrompt(null);
  }, []);

  const save = useCallback(
    async (scope: EventScope): Promise<void> => {
      setIsBusy(true);
      setFeedback(NO_EVENT_FORM_FEEDBACK);
      const input = toEventInput({ draft, savedEvent: event, timeZone });
      const updateResult = await eventsClient.update({
        earliestRepeatStart: resolveEarliestRepeatStart({ timeZone, today: clock.today() }),
        id: event.id,
        update: toEventUpdate({ input, scope }),
      });
      setIsBusy(false);
      setPrompt(null);

      if (updateResult.ok) {
        onSaved(updateResult.value);
        return;
      }

      setFeedback(toEventFormFeedback(updateResult.error));
    },
    [clock, draft, event, eventsClient, onSaved, timeZone],
  );

  const remove = useCallback(
    async (scope: EventScope): Promise<void> => {
      setIsBusy(true);
      setFeedback(NO_EVENT_FORM_FEEDBACK);
      const removeResult = await eventsClient.remove({ id: event.id, scope });
      setIsBusy(false);
      setPrompt(null);

      if (removeResult.ok) {
        onRemoved();
        return;
      }

      setFeedback(toEventFormFeedback(removeResult.error));
    },
    [event.id, eventsClient, onRemoved],
  );

  const requestSave = useCallback((): void => {
    const planResult = planEventSave({
      draft,
      earliestRepeatStart: resolveEarliestRepeatStart({ timeZone, today: clock.today() }),
      event,
      timeZone,
    });

    if (!planResult.ok) {
      setFeedback({ issues: planResult.error, message: null });
      return;
    }

    if (planResult.value.isScopeAsked) {
      setPrompt(EventEditorPrompt.Save);
      return;
    }

    void save(planResult.value.scopes[0]);
  }, [clock, draft, event, save, timeZone]);

  const requestDelete = useCallback((): void => {
    setFeedback(NO_EVENT_FORM_FEEDBACK);
    setPrompt(EventEditorPrompt.Delete);
  }, []);

  const cancelPrompt = useCallback((): void => setPrompt(null), []);

  return {
    cancelPrompt,
    draft,
    feedback,
    isBusy,
    isDirty,
    prompt,
    remove,
    requestDelete,
    requestSave,
    save,
    saveScopes,
    updateDraft,
  };
}
