import type { ReactNode } from 'react';
import type { BackendResult } from '../../common/backend-client/types';
import type { LoadState } from '../../common/load-state/types';
import type { RegionalSettings } from '../../common/regional/types';

// The settings the backend keeps for the signed-in user.
export interface UserPreferences {
  readonly timeZone: string;
}

// Reads and replaces the signed-in user's preferences.
export interface PreferencesClient {
  // The browser zone only seeds preferences that do not exist yet.
  readonly get: (browserTimeZone: string) => BackendResult<UserPreferences>;
  readonly update: (preferences: UserPreferences) => BackendResult<UserPreferences>;
}

// What the preferences provider knows about the load and any later save.
export interface ResolvePreferencesViewParams {
  readonly browserSettings: RegionalSettings;
  readonly loadState: LoadState;
  readonly loadedPreferences: UserPreferences | null;
  readonly savedPreferences: UserPreferences | null;
}

// What the app renders: whether to keep waiting, and the settings to show dates with.
export interface PreferencesView {
  readonly hasLoadFailed: boolean;
  readonly isPending: boolean;
  readonly settings: RegionalSettings;
}

// What signed-in pages can read and change about the user's preferences.
export interface PreferencesContextValue {
  readonly hasLoadFailed: boolean;
  readonly saveTimeZone: (timeZone: string) => BackendResult<UserPreferences>;
  readonly timeZone: string;
}

// The browser settings the user's saved preferences are laid over.
export interface PreferencesProviderProps {
  readonly browserSettings: RegionalSettings;
  readonly children: ReactNode;
}

// The zone in use and the zones the browser can list.
export interface ListTimeZoneOptionsParams {
  readonly currentTimeZone: string;
  readonly supportedTimeZones: readonly string[];
}

// Lifecycle of one save from the time zone form.
export enum TimeZoneFormState {
  Ready,
  Saving,
}

// What decides whether the form offers to save.
export interface CanSaveTimeZoneParams {
  readonly currentTimeZone: string;
  readonly hasLoadFailed: boolean;
  readonly selectedTimeZone: string;
  readonly state: TimeZoneFormState;
}

// Everything the time zone form renders and does.
export interface TimeZoneFormModel {
  readonly canSave: boolean;
  readonly failureMessage: string | null;
  readonly hasLoadFailed: boolean;
  readonly isSaving: boolean;
  readonly save: () => Promise<void>;
  readonly selectedTimeZone: string;
  readonly selectTimeZone: (timeZone: string) => void;
  readonly timeZoneOptions: readonly string[];
}
