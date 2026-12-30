import { Hono } from 'hono';
import { createDatabase } from './modules/LocalSqLiteDatabase';
import { registerApi, type ApiEnvironment } from './modules/api';
import { registerAuthRoutes } from './modules/auth/controller';
import { registerExpensesRoutes } from './modules/expenses/controller';
import { registerNotesRoutes } from './modules/notes/controller';
import { registerTagRoutes } from './modules/tags/controller';
import { registerTaskRoutes } from './modules/tasks/controller';
import { registerUserRoutes } from './modules/user/controller';
import { registerViewRoutes } from './modules/views/controller';
import { registerExportRoutes } from './modules/export/controller';
import { registerPreferenceRoutes } from './modules/preferences/controller';
import { registerEventRoutes } from './modules/events/controller';

/** Hosts the HTTP API in Cloudflare's serverless runtime. */
const app = new Hono<ApiEnvironment>();
const dependencies = { app, databaseFactory: createDatabase };

registerApi(dependencies);
registerAuthRoutes(dependencies);
registerTagRoutes(dependencies);
registerNotesRoutes(dependencies);
registerTaskRoutes(dependencies);
registerExpensesRoutes(dependencies);
registerViewRoutes(dependencies);
registerExportRoutes(dependencies);
registerEventRoutes(dependencies);
registerUserRoutes(dependencies);
registerPreferenceRoutes(dependencies);

export default app;
