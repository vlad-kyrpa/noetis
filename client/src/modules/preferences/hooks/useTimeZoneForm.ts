import { useCallback, useMemo, useState } from 'react';
import { usePreferences } from '../context/usePreferences';
import { canSaveTimeZone, toTimeZoneFailureMessage } from '../time-zone-form-state';
import { listTimeZoneOptions } from '../time-zones';
import { TimeZoneFormState } from '../types';
import type { TimeZoneFormModel } from '../types';

// Owns the time zone picker. Until the user picks something, it follows the zone in use.
export function useTimeZoneForm(): TimeZoneFormModel {
  const { hasLoadFailed, saveTimeZone, timeZone } = usePreferences();
  const [draftTimeZone, setDraftTimeZone] = useState<string | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [state, setState] = useState(TimeZoneFormState.Ready);
  const selectedTimeZone = draftTimeZone ?? timeZone;
  const timeZoneOptions = useMemo(
    () =>
      listTimeZoneOptions({
        currentTimeZone: timeZone,
        supportedTimeZones: Intl.supportedValuesOf('timeZone'),
      }),
    [timeZone],
  );
  const canSave = canSaveTimeZone({
    currentTimeZone: timeZone,
    hasLoadFailed,
    selectedTimeZone,
    state,
  });

  const selectTimeZone = useCallback((selected: string): void => {
    setDraftTimeZone(selected);
    setFailureMessage(null);
  }, []);

  const save = useCallback(async (): Promise<void> => {
    setState(TimeZoneFormState.Saving);
    setFailureMessage(null);
    const updateResult = await saveTimeZone(selectedTimeZone);
    setState(TimeZoneFormState.Ready);

    if (updateResult.ok) {
      setDraftTimeZone(null);
      return;
    }

    setFailureMessage(toTimeZoneFailureMessage(updateResult.error));
  }, [saveTimeZone, selectedTimeZone]);

  return {
    canSave,
    failureMessage,
    hasLoadFailed,
    isSaving: state === TimeZoneFormState.Saving,
    save,
    selectedTimeZone,
    selectTimeZone,
    timeZoneOptions,
  };
}
