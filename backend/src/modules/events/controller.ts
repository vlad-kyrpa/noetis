import type { ApiDependencies } from '../api';
import { accessAuthenticationMiddleware } from '../auth/middleware/auth-middleware';
import { createEventHandler, validateCreateEvent } from './routes/create';
import { getEventsHandler, validateGetEvents } from './routes/get';
import { getEventHandler, validateGetEvent } from './routes/get-by-id';
import { removeEventHandler, validateRemoveEvent } from './routes/remove';
import { updateEventHandler, validateUpdateEvent } from './routes/update';

/** Connects each Events handler factory to its public HTTP path. */
export const registerEventRoutes = (dependencies: ApiDependencies): void => {
  const { app, databaseFactory } = dependencies;
  app.post(
    '/api/events',
    accessAuthenticationMiddleware,
    validateCreateEvent,
    createEventHandler({ databaseFactory }),
  );
  app.get(
    '/api/events',
    accessAuthenticationMiddleware,
    validateGetEvents,
    getEventsHandler({ databaseFactory }),
  );
  app.get(
    '/api/events/:id',
    accessAuthenticationMiddleware,
    validateGetEvent,
    getEventHandler({ databaseFactory }),
  );
  app.put(
    '/api/events/:id',
    accessAuthenticationMiddleware,
    validateUpdateEvent,
    updateEventHandler({ databaseFactory }),
  );
  app.delete(
    '/api/events/:id',
    accessAuthenticationMiddleware,
    validateRemoveEvent,
    removeEventHandler({ databaseFactory }),
  );
};
