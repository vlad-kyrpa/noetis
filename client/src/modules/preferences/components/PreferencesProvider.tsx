import { Alert, Tone } from 'myralios-ui';
import { useCallback, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { createRegionalClock } from '../../../common/regional/regional-clock';
import { RegionalProvider } from '../../../common/regional/RegionalProvider';
import { preferencesClientModule } from '../api/preferences-client';
import { PreferencesContext } from '../context/preferences-context';
import { resolvePreferencesView } from '../preferences-view';
import type { PreferencesContextValue, PreferencesProviderProps, UserPreferences } from '../types';

const NO_PREFERENCES: UserPreferences | null = null;
const SINGLE_SUBMISSION = 0;

/**
 * Loads the signed-in user's preferences and overrides the regional settings below it. It must
 * mount only while signed in: unmounting is what forgets one user's zone before the next.
 */
export function PreferencesProvider({
  browserSettings,
  children,
}: PreferencesProviderProps): ReactElement {
  const preferencesClient = useModuleClient(preferencesClientModule);
  const { state, value: loadedPreferences } = useQueryLoad({
    emptyValue: NO_PREFERENCES,
    load: preferencesClient.get,
    query: browserSettings.timeZone,
    submission: SINGLE_SUBMISSION,
  });
  const [savedPreferences, setSavedPreferences] = useState<UserPreferences | null>(NO_PREFERENCES);
  const { hasLoadFailed, isPending, settings } = resolvePreferencesView({
    browserSettings,
    loadState: state,
    loadedPreferences,
    savedPreferences,
  });
  const { firstDayOfWeek, locale, timeZone } = settings;
  const regionalSettings = useMemo(
    () => ({ firstDayOfWeek, locale, timeZone }),
    [firstDayOfWeek, locale, timeZone],
  );
  const clock = useMemo(() => createRegionalClock(regionalSettings), [regionalSettings]);

  // Applies the new zone everywhere as soon as the backend has stored it.
  const saveTimeZone = useCallback<PreferencesContextValue['saveTimeZone']>(
    async (selectedTimeZone) => {
      const updateResult = await preferencesClient.update({ timeZone: selectedTimeZone });

      if (updateResult.ok) {
        setSavedPreferences(updateResult.value);
      }

      return updateResult;
    },
    [preferencesClient],
  );
  const preferences = useMemo(
    () => ({ hasLoadFailed, saveTimeZone, timeZone }),
    [hasLoadFailed, saveTimeZone, timeZone],
  );

  return isPending ? (
    <Alert tone={Tone.Info}>Loading preferences…</Alert>
  ) : (
    <PreferencesContext.Provider value={preferences}>
      <RegionalProvider clock={clock} settings={regionalSettings}>
        {children}
      </RegionalProvider>
    </PreferencesContext.Provider>
  );
}
