import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { CacheKey } from '../api/types';
import { createResponseCache } from './create-response-cache';
import type { ResponseCache } from './types';

const LIFETIME_MS = 1000;
const URL = '/api/tasks';

interface FakeClock {
  current: number;
}

interface StoreBodyParams {
  cache: ResponseCache;
  cacheKey: CacheKey;
  url: string;
}

// A clock the test moves by hand, so expiry needs no real timers.
const createCacheWithClock = (): { cache: ResponseCache; clock: FakeClock } => {
  const clock = { current: 0 };

  return {
    cache: createResponseCache({
      lifetimeMs: LIFETIME_MS,
      // Follows the clock the test moves.
      now: () => clock.current,
    }),
    clock,
  };
};

// Stores a response under the generation that is current right now.
const storeUrl = ({ cache, cacheKey, url }: StoreBodyParams): void =>
  cache.store({
    cacheKey,
    generation: cache.captureGeneration(cacheKey),
    response: new Response(url),
    url,
  });

/** A hit must be readable every time although a body can be consumed only once. */
test('a stored response is returned as a fresh clone on every read', async () => {
  const { cache } = createCacheWithClock();

  assert.equal(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
  storeUrl({ cache, cacheKey: CacheKey.Tasks, url: URL });

  assert.equal(await cache.read({ cacheKey: CacheKey.Tasks, url: URL })?.text(), URL);
  assert.equal(await cache.read({ cacheKey: CacheKey.Tasks, url: URL })?.text(), URL);
});

/** Entries stop counting once their lifetime has passed. */
test('an entry expires after its lifetime', () => {
  const { cache, clock } = createCacheWithClock();
  storeUrl({ cache, cacheKey: CacheKey.Tasks, url: URL });

  clock.current = LIFETIME_MS - 1;
  assert.notEqual(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
  clock.current = LIFETIME_MS;
  assert.equal(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
});

/** Rewinding the clock shows whether the expired entry was really dropped. */
test('storing prunes expired entries of every key', () => {
  const { cache, clock } = createCacheWithClock();
  storeUrl({ cache, cacheKey: CacheKey.Tasks, url: URL });

  clock.current = LIFETIME_MS;
  storeUrl({ cache, cacheKey: CacheKey.Notes, url: '/api/notes' });
  clock.current = 0;

  assert.equal(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
});

/** A mutation of one module must not throw away unrelated responses. */
test('clearing keys leaves the other keys cached', () => {
  const { cache } = createCacheWithClock();
  storeUrl({ cache, cacheKey: CacheKey.Tasks, url: URL });
  storeUrl({ cache, cacheKey: CacheKey.Expenses, url: '/api/expenses' });

  cache.clearKeys([CacheKey.Tasks]);

  assert.equal(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
  assert.notEqual(cache.read({ cacheKey: CacheKey.Expenses, url: '/api/expenses' }), undefined);
});

/** A response requested before a clear is already stale when it arrives. */
test('a response captured before a clear is not stored', () => {
  const clears: ReadonlyArray<(cache: ResponseCache) => void> = [
    (cache) => cache.clearKeys([CacheKey.Tasks]),
    (cache) => cache.clearAll(),
  ];

  clears.forEach((clear) => {
    const { cache } = createCacheWithClock();
    const generation = cache.captureGeneration(CacheKey.Tasks);

    clear(cache);
    cache.store({ cacheKey: CacheKey.Tasks, generation, response: new Response(), url: URL });

    assert.equal(cache.read({ cacheKey: CacheKey.Tasks, url: URL }), undefined);
  });
});

/** Signing in or out must leave nothing of the previous user behind. */
test('clearing everything empties all keys', () => {
  const { cache } = createCacheWithClock();
  Object.values(CacheKey).forEach((cacheKey) => storeUrl({ cache, cacheKey, url: URL }));

  cache.clearAll();

  Object.values(CacheKey).forEach((cacheKey) =>
    assert.equal(cache.read({ cacheKey, url: URL }), undefined),
  );
});
