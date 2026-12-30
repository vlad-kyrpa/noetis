import { LoadState } from '../../common/load-state/types';
import { isKnownTimeZone } from './time-zones';
import type { PreferencesView, ResolvePreferencesViewParams } from './types';

// Overrides the browser zone with the user's one. A failed load, or a zone this browser does not
// know, leaves the browser zone so the app keeps working.
export const resolvePreferencesView = ({
  browserSettings,
  loadState,
  loadedPreferences,
  savedPreferences,
}: ResolvePreferencesViewParams): PreferencesView => {
  const preferences = savedPreferences ?? loadedPreferences;
  const hasNoSave = savedPreferences === null;
  const isUnanswered = loadState === LoadState.Idle || loadState === LoadState.Loading;
  const isUsable = preferences !== null && isKnownTimeZone(preferences.timeZone);

  return {
    hasLoadFailed: hasNoSave && loadState === LoadState.Failed,
    isPending: hasNoSave && isUnanswered,
    settings: isUsable ? { ...browserSettings, timeZone: preferences.timeZone } : browserSettings,
  };
};
