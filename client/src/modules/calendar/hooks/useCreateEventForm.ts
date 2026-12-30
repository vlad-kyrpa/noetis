import { useCallback, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useRegional } from '../../../common/regional/useRegional';
import { NO_EVENT_FORM_FEEDBACK, toEventFormFeedback } from '../api/event-form-feedback';
import { eventsClientModule } from '../api/events-client';
import type { CreateEventFormModel, EventDraft, UseCreateEventFormParams } from '../types';
import { resolveEarliestRepeatStart, toEventInput } from '../views/event-draft';

/** Owns the new event form and its submit. */
export function useCreateEventForm({
  defaults,
  onCreated,
}: UseCreateEventFormParams): CreateEventFormModel {
  const eventsClient = useModuleClient(eventsClientModule);
  const { clock, settings } = useRegional();
  const [draft, setDraft] = useState(defaults);
  const [feedback, setFeedback] = useState(NO_EVENT_FORM_FEEDBACK);
  const [isBusy, setIsBusy] = useState(false);

  const updateDraft = useCallback((changes: Partial<EventDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFeedback(NO_EVENT_FORM_FEEDBACK);
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    const { timeZone } = settings;

    setIsBusy(true);
    setFeedback(NO_EVENT_FORM_FEEDBACK);
    const createResult = await eventsClient.create({
      earliestRepeatStart: resolveEarliestRepeatStart({ timeZone, today: clock.today() }),
      input: toEventInput({ draft, savedEvent: null, timeZone }),
    });
    setIsBusy(false);

    if (createResult.ok) {
      onCreated(createResult.value);
      return;
    }

    setFeedback(toEventFormFeedback(createResult.error));
  }, [clock, draft, eventsClient, onCreated, settings]);

  return { draft, feedback, isBusy, submit, updateDraft };
}
