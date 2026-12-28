import type { CacheKey, HttpMethods } from '../api/types';

export interface ResponseCacheDependencies {
  readonly lifetimeMs: number;
  // Current time in milliseconds; injected so expiry can be tested without timers.
  readonly now: () => number;
}

// Identifies one cached response: its group and its full URL including the query.
export interface CacheEntryLocation {
  readonly cacheKey: CacheKey;
  readonly url: string;
}

export interface StoreResponseParams extends CacheEntryLocation {
  // Captured when the request started; a clear since then makes the response stale.
  readonly generation: number;
  readonly response: Response;
}

export interface ResponseCache {
  captureGeneration: (cacheKey: CacheKey) => number;
  clearAll: () => void;
  clearKeys: (cacheKeys: readonly CacheKey[]) => void;
  // Returns a copy whose body has not been read, or `undefined` on a miss.
  read: (location: CacheEntryLocation) => Response | undefined;
  store: (params: StoreResponseParams) => void;
}

export interface CachedHttpMethodsDependencies {
  readonly cache: ResponseCache;
  readonly methods: HttpMethods;
}
