import { createContext } from 'react';
import type { PreferencesContextValue } from '../types';

// Null until `PreferencesProvider` mounts, so a missing provider fails loudly.
export const PreferencesContext = createContext<PreferencesContextValue | null>(null);
