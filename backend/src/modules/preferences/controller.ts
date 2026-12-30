import type { ApiDependencies } from '../api';
import { accessAuthenticationMiddleware } from '../auth/middleware/auth-middleware';
import { getPreferencesHandler, validateGetPreferences } from './routes/get';
import { updatePreferencesHandler, validateUpdatePreferences } from './routes/update';

/** Connects each Preferences handler factory to its public HTTP path. */
export const registerPreferenceRoutes = (dependencies: ApiDependencies): void => {
  const { app, databaseFactory } = dependencies;
  app.get(
    '/api/preferences',
    accessAuthenticationMiddleware,
    validateGetPreferences,
    getPreferencesHandler({ databaseFactory }),
  );
  app.put(
    '/api/preferences',
    accessAuthenticationMiddleware,
    validateUpdatePreferences,
    updatePreferencesHandler({ databaseFactory }),
  );
};
