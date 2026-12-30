import { CacheKey } from '../../../common/api/types';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { PreferencesClient } from '../types';
import { decodeUserPreferences } from './decoders';
import { validateUserPreferences } from './validators';

const PREFERENCES_MODULE_PATH = '/preferences';
const PREFERENCES_ROOT = '';

// Binds the preferences endpoints to a pre-authorised backend client.
const createPreferencesClient = (client: BackendClient): PreferencesClient => ({
  // The cache is cleared whenever the session changes, so no other user's answer is reused.
  get: (browserTimeZone) =>
    client.get({
      cacheKey: CacheKey.Preferences,
      decode: decodeUserPreferences,
      path: PREFERENCES_ROOT,
      query: { timeZone: browserTimeZone },
    }),
  // Replaces the preferences and drops the answer that no longer matches them.
  update: (preferences) =>
    client.put({
      body: preferences,
      clearCacheKeys: [CacheKey.Preferences],
      decode: decodeUserPreferences,
      path: PREFERENCES_ROOT,
      validator: validateUserPreferences,
    }),
});

// Use with `useModuleClient(preferencesClientModule)` inside components and hooks.
export const preferencesClientModule: ModuleClientDefinition<PreferencesClient> = {
  create: createPreferencesClient,
  modulePath: PREFERENCES_MODULE_PATH,
};
