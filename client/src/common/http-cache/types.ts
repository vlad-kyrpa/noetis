import type { CacheKey, HttpMethods } from '../api/types';

export interface ResponseCacheDependencies {
  readonly lifetimeMs: number;
  readonly now: () => number;
}

export interface CacheEntryLocation {
  readonly cacheKey: CacheKey;
  readonly url: string;
}

export interface StoreResponseParams extends CacheEntryLocation {
  readonly generation: number;
  readonly response: Response;
}

export interface ResponseCache {
  captureGeneration: (cacheKey: CacheKey) => number;
  clearAll: () => void;
  clearKeys: (cacheKeys: readonly CacheKey[]) => void;
  read: (location: CacheEntryLocation) => Response | undefined;
  store: (params: StoreResponseParams) => void;
}

export interface CachedHttpMethodsDependencies {
  readonly cache: ResponseCache;
  readonly methods: HttpMethods;
}
