import { http } from '../common/api/http';
import {
  createBackendClientFactory,
  createModuleClient,
} from '../common/backend-client/create-backend-client-factory';
import {
  createResponseCache,
  RESPONSE_CACHE_LIFETIME_MS,
} from '../common/http-cache/create-response-cache';
import { createCachedHttpMethods } from '../common/http-cache/create-cached-http-methods';
import { readBrowserRegionalEnvironment } from '../common/regional/browser-regional-environment';
import { createRegionalClock } from '../common/regional/regional-clock';
import { resolveRegionalSettings } from '../common/regional/resolve-regional-settings';
import { createBrowserTokenStorage } from '../common/token-storage/browser-token-storage';
import { createAuthApi } from '../modules/auth/api/auth-api';
import { authClientModule } from '../modules/auth/api/auth-client';
import { createAuthSession } from '../modules/auth/session/create-auth-session';
import { SessionEvent } from '../modules/auth/session/types';

export const API_BASE_URL = '/api';

// Composition root: the app's stateful objects are created exactly once, here, and passed down.
export const tokenStorage = createBrowserTokenStorage();

export const authApi = createAuthApi({ baseUrl: API_BASE_URL, methods: http });

export const authSession = createAuthSession({ authApi, tokenStorage });

const responseCache = createResponseCache({
  lifetimeMs: RESPONSE_CACHE_LIFETIME_MS,
  now: Date.now,
});

// A token rotation keeps the same user, so what is cached stays valid.
const keepResponseCache = (): void => undefined;

const SESSION_EVENT_TO_CACHE_ACTION: Readonly<Record<SessionEvent, () => void>> = {
  [SessionEvent.SignedIn]: responseCache.clearAll,
  [SessionEvent.Refreshed]: keepResponseCache,
  [SessionEvent.Expired]: responseCache.clearAll,
  [SessionEvent.SignedOut]: responseCache.clearAll,
};

authSession.subscribe((event) => SESSION_EVENT_TO_CACHE_ACTION[event]());

// Another tab can switch accounts through the shared token storage without any session event
// here; browsers report only other tabs' changes through `storage`.
const clearCacheAfterOtherTabChange = (): void => responseCache.clearAll();

window.addEventListener('storage', clearCacheAfterOtherTabChange);

// Every feature client is built from this factory, so all of them share the session's
// token injection and single-flight refresh.
export const backendClientFactory = createBackendClientFactory({
  accessTokenFactory: authSession.accessTokenFactory,
  baseUrl: API_BASE_URL,
  methods: createCachedHttpMethods({ cache: responseCache, methods: http }),
  refreshTokenFactory: authSession.refreshTokenFactory,
});

export const authClient = createModuleClient({
  factory: backendClientFactory,
  module: authClientModule,
});

// Browser locale, time zone and week start, read once. Signed-in pages replace the time zone
// with the user's saved one through `PreferencesProvider`.
export const regionalSettings = resolveRegionalSettings(readBrowserRegionalEnvironment());

export const regionalClock = createRegionalClock(regionalSettings);
