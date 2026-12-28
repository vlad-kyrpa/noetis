import { CacheKey } from '../api/types';

// Tasks and notes embed links to each other, so changing either makes both stale.
export const LINKED_RECORD_CACHE_KEYS: readonly CacheKey[] = [CacheKey.Tasks, CacheKey.Notes];

// Record lists can be filtered by a saved view, so changing or removing one makes them stale too.
export const VIEW_CHANGE_CACHE_KEYS: readonly CacheKey[] = [
  CacheKey.Views,
  CacheKey.Tasks,
  CacheKey.Notes,
  CacheKey.Expenses,
];
