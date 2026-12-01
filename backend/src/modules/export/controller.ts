import type { ApiDependencies } from '../api';
import { accessAuthenticationMiddleware } from '../auth/middleware/auth-middleware';
import { getExportPageHandler, validateGetExportPage } from './routes/get-page';

/** Installs the paged export endpoint, kept apart from list queries so it stays bounded. */
export const registerExportRoutes = ({ app, databaseFactory }: ApiDependencies): void => {
  app.get(
    '/api/export/:collection',
    accessAuthenticationMiddleware,
    validateGetExportPage,
    getExportPageHandler({ databaseFactory }),
  );
};
