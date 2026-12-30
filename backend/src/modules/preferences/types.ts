import type { Result } from '../common/utils/result';
import type { Database } from '../Database';

/** The settings one user keeps, stored together as one JSON document. */
export interface UserPreferences {
  readonly timeZone: string;
}

/** Defines storage-agnostic behavior over the caller's own preferences. */
export interface PreferencesService {
  getOrCreate(browserTimeZone: string | undefined): Promise<Result<UserPreferences>>;
  update(preferences: UserPreferences): Promise<UserPreferences>;
}

/** Binds the preferences service to one user's storage. */
export interface PreferencesServiceDependencies {
  readonly database: Database;
  readonly userId: string;
}
