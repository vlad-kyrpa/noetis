import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { LoadState } from '../../common/load-state/types';
import { Weekday } from '../../common/regional/types';
import type { RegionalSettings } from '../../common/regional/types';
import { resolvePreferencesView } from './preferences-view';

const BROWSER_SETTINGS: RegionalSettings = {
  firstDayOfWeek: Weekday.Sunday,
  locale: 'en-GB',
  timeZone: 'Europe/London',
};

// The browser settings with only the zone replaced.
const inZone = (timeZone: string): RegionalSettings => ({ ...BROWSER_SETTINGS, timeZone });

describe('when the preferences are still loading', () => {
  const pendingStates = new Map([
    ['waits while loading', LoadState.Loading],
    ['waits before loading has started', LoadState.Idle],
  ]);

  for (const [behaviour, loadState] of pendingStates) {
    it(behaviour, () => {
      const view = resolvePreferencesView({
        browserSettings: BROWSER_SETTINGS,
        loadState,
        loadedPreferences: null,
        savedPreferences: null,
      });

      assert.deepStrictEqual(view, {
        hasLoadFailed: false,
        isPending: true,
        settings: BROWSER_SETTINGS,
      });
    });
  }
});

describe('when the preferences have loaded', () => {
  it("replaces only the time zone with the user's one", () => {
    const view = resolvePreferencesView({
      browserSettings: BROWSER_SETTINGS,
      loadState: LoadState.Ready,
      loadedPreferences: { timeZone: 'Asia/Tokyo' },
      savedPreferences: null,
    });

    assert.deepStrictEqual(view, {
      hasLoadFailed: false,
      isPending: false,
      settings: inZone('Asia/Tokyo'),
    });
  });

  it('prefers a zone saved since then', () => {
    const view = resolvePreferencesView({
      browserSettings: BROWSER_SETTINGS,
      loadState: LoadState.Ready,
      loadedPreferences: { timeZone: 'Asia/Tokyo' },
      savedPreferences: { timeZone: 'Europe/Berlin' },
    });

    assert.deepStrictEqual(view.settings, inZone('Europe/Berlin'));
  });

  it('keeps the browser zone when this browser does not know the saved one', () => {
    const view = resolvePreferencesView({
      browserSettings: BROWSER_SETTINGS,
      loadState: LoadState.Ready,
      loadedPreferences: { timeZone: 'Mars/Olympus' },
      savedPreferences: null,
    });

    assert.deepStrictEqual(view.settings, BROWSER_SETTINGS);
  });
});

describe('when loading the preferences failed', () => {
  it('lets the app run in the browser zone', () => {
    const view = resolvePreferencesView({
      browserSettings: BROWSER_SETTINGS,
      loadState: LoadState.Failed,
      loadedPreferences: null,
      savedPreferences: null,
    });

    assert.deepStrictEqual(view, {
      hasLoadFailed: true,
      isPending: false,
      settings: BROWSER_SETTINGS,
    });
  });

  it('forgets the failure once a zone is saved', () => {
    const view = resolvePreferencesView({
      browserSettings: BROWSER_SETTINGS,
      loadState: LoadState.Failed,
      loadedPreferences: null,
      savedPreferences: { timeZone: 'Asia/Tokyo' },
    });

    assert.deepStrictEqual(view, {
      hasLoadFailed: false,
      isPending: false,
      settings: inZone('Asia/Tokyo'),
    });
  });
});
