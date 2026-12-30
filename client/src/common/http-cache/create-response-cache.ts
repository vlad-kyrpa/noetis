import { CacheKey } from '../api/types';
import type { ResponseCache, ResponseCacheDependencies } from './types';

export const RESPONSE_CACHE_LIFETIME_MS = 3 * 60 * 1000;

interface CacheEntry {
  readonly expiresAt: number;
  readonly response: Response;
}

interface CacheBucket {
  readonly entries: Map<string, CacheEntry>;
  generation: number;
}

// Starts one key's group with nothing cached.
const createCacheBucket = (): CacheBucket => ({ entries: new Map(), generation: 0 });

// Creates the single store of cached responses; it is the only owner of that state.
export const createResponseCache = ({
  lifetimeMs,
  now,
}: ResponseCacheDependencies): ResponseCache => {
  const buckets: Readonly<Record<CacheKey, CacheBucket>> = {
    [CacheKey.Tasks]: createCacheBucket(),
    [CacheKey.Notes]: createCacheBucket(),
    [CacheKey.Expenses]: createCacheBucket(),
    [CacheKey.Views]: createCacheBucket(),
    [CacheKey.Events]: createCacheBucket(),
    [CacheKey.Preferences]: createCacheBucket(),
  };

  // Tells whether an entry has outlived its lifetime.
  const isExpired = (entry: CacheEntry): boolean => entry.expiresAt <= now();

  // Drops expired entries so URLs that are never read again do not pile up.
  const pruneExpiredEntries = (): void =>
    Object.values(buckets).forEach(({ entries }) =>
      entries.forEach((entry, url) => {
        if (isExpired(entry)) {
          entries.delete(url);
        }
      }),
    );

  // Empties the given groups and invalidates their requests that are still in flight.
  const clearKeys = (cacheKeys: readonly CacheKey[]): void =>
    cacheKeys.forEach((cacheKey) => {
      const bucket = buckets[cacheKey];
      bucket.entries.clear();
      bucket.generation += 1;
    });

  return {
    // Marks the moment a request starts, to compare against when its response arrives.
    captureGeneration: (cacheKey) => buckets[cacheKey].generation,
    // Forgets everything, e.g. when the signed-in user changes.
    clearAll: () => clearKeys(Object.values(CacheKey)),
    clearKeys,
    // A body can be read only once, so every hit hands out its own clone.
    read: ({ cacheKey, url }) => {
      const entry = buckets[cacheKey].entries.get(url);

      return entry === undefined || isExpired(entry) ? undefined : entry.response.clone();
    },
    // Keeps a clone, leaving the original body for the caller of the request.
    store: ({ cacheKey, generation, response, url }) => {
      const bucket = buckets[cacheKey];

      if (bucket.generation !== generation) {
        return;
      }

      pruneExpiredEntries();
      bucket.entries.set(url, { expiresAt: now() + lifetimeMs, response: response.clone() });
    },
  };
};
