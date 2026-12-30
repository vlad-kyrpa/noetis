import { eq } from 'drizzle-orm';
import { userPreferences } from '../../../database/schema';
import type { PreferencesService, PreferencesServiceDependencies } from '../types';
import {
  parseStoredPreferences,
  resolveInitialTimeZone,
  serializePreferences,
} from './preferences-settings';

/**
 * Builds the Preferences service for one user on top of the D1 database abstraction. A read inserts
 * or ignores before selecting, so parallel first fetches agree on one row.
 */
export const preferencesServiceFactory = ({
  database,
  userId,
}: PreferencesServiceDependencies): PreferencesService => ({
  getOrCreate: async (browserTimeZone) => {
    const timeZone = resolveInitialTimeZone(browserTimeZone);
    await database
      .insert(userPreferences)
      .values({ userId, settings: serializePreferences({ timeZone }), updatedAt: new Date() })
      .onConflictDoNothing();
    const [stored] = await database
      .select({ settings: userPreferences.settings })
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));

    if (stored === undefined) {
      throw new Error(`Preferences of user ${userId} are missing right after their creation`);
    }

    return parseStoredPreferences(stored.settings);
  },
  update: async (preferences) => {
    const written = { settings: serializePreferences(preferences), updatedAt: new Date() };
    await database
      .insert(userPreferences)
      .values({ userId, ...written })
      .onConflictDoUpdate({ target: userPreferences.userId, set: written });
    return preferences;
  },
});
