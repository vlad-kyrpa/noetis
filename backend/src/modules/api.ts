import type { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AuthPrincipal } from './auth/types';
import type { Database } from './Database';
import { failure } from './common/utils/result';

/** Every API path; the SPA's static assets are served before the Worker runs. */
const API_ROUTES = '/api/*';
const CACHE_CONTROL_HEADER = 'Cache-Control';
const NO_STORE = 'no-store';

/** Describes the D1 binding exposed to every API route. */
export interface ApiBindings {
  readonly DB: D1Database;
  readonly AUTH_TOKEN_SECRET: string;
  readonly ALLOW_REGISTRATIONS: string;
}

/** Defines request-scoped values made available by API middleware. */
export interface ApiVariables {
  readonly authPrincipal: AuthPrincipal;
}

/** Defines the Hono environment shared by every API controller. */
export interface ApiEnvironment {
  readonly Bindings: ApiBindings;
  readonly Variables: ApiVariables;
}

/** Describes dependencies shared by feature module controllers. */
export interface ApiDependencies {
  readonly app: Hono<ApiEnvironment>;
  readonly databaseFactory: (binding: D1Database) => Database;
}

/** Installs API-wide behavior that does not belong to a feature module. */
export const registerApi = (params: ApiDependencies): void => {
  // Registered before every feature route, so all API responses get the hardening headers.
  params.app.use(API_ROUTES, secureHeaders());
  // Responses carry one user's data, so no browser or proxy may keep a copy.
  params.app.use(API_ROUTES, async (context, next) => {
    await next();
    context.header(CACHE_CONTROL_HEADER, NO_STORE);
  });
  const healthHandler = (context: { readonly json: (value: { readonly ok: true }) => Response }) =>
    context.json({ ok: true });
  params.app.get('/api/health', healthHandler);
  params.app.post('/api/health', healthHandler);
  params.app.notFound((context) => context.json(failure('Not found'), 404));
};
