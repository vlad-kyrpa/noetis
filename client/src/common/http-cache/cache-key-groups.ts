import { CacheKey } from '../api/types';

export const LINKED_RECORD_CACHE_KEYS: readonly CacheKey[] = [CacheKey.Tasks, CacheKey.Notes];

export const VIEW_CHANGE_CACHE_KEYS: readonly CacheKey[] = [
  CacheKey.Views,
  CacheKey.Tasks,
  CacheKey.Notes,
  CacheKey.Expenses,
];
