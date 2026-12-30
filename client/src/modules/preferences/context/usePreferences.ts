import { useContext } from 'react';
import type { PreferencesContextValue } from '../types';
import { PreferencesContext } from './preferences-context';

// Reads the signed-in user's preferences; a missing provider is a wiring bug, so it throws.
export function usePreferences(): PreferencesContextValue {
  const preferences = useContext(PreferencesContext);

  if (preferences === null) {
    throw new Error('PreferencesProvider is required before using usePreferences.');
  }

  return preferences;
}
