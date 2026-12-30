import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { failure, success } from '../../common/utils/result';
import {
  isKnownTimeZone,
  parseStoredPreferences,
  resolveInitialTimeZone,
  serializePreferences,
} from './preferences-settings';

const INVALID_STORED = failure('Stored preferences are invalid');

describe('when a time zone name is checked', () => {
  const cases = new Map([
    ['accepts an area and city name', { timeZone: 'Europe/Berlin', isKnown: true }],
    ['accepts UTC', { timeZone: 'UTC', isKnown: true }],
    ['rejects a name no zone has', { timeZone: 'Mars/Olympus', isKnown: false }],
    ['rejects an empty name', { timeZone: '', isKnown: false }],
    ['rejects a fixed offset', { timeZone: '+02:00', isKnown: false }],
    ['rejects a negative fixed offset', { timeZone: '-05:00', isKnown: false }],
  ]);

  for (const [behaviour, { timeZone, isKnown }] of cases) {
    it(behaviour, () => {
      assert.equal(isKnownTimeZone(timeZone), isKnown);
    });
  }
});

describe('when preferences are first created', () => {
  const cases = new Map([
    ['keeps a known browser zone', { browserTimeZone: 'Asia/Tokyo', expected: 'Asia/Tokyo' }],
    ['uses UTC for an unknown browser zone', { browserTimeZone: 'Nowhere', expected: 'UTC' }],
    ['uses UTC for a missing browser zone', { browserTimeZone: undefined, expected: 'UTC' }],
  ]);

  for (const [behaviour, { browserTimeZone, expected }] of cases) {
    it(behaviour, () => {
      assert.equal(resolveInitialTimeZone(browserTimeZone), expected);
    });
  }
});

describe('when stored preferences are read', () => {
  it('returns the stored time zone', () => {
    assert.deepStrictEqual(
      parseStoredPreferences('{"timeZone":"Europe/Kyiv"}'),
      success({ timeZone: 'Europe/Kyiv' }),
    );
  });

  it('drops settings it does not know', () => {
    assert.deepStrictEqual(
      parseStoredPreferences('{"timeZone":"UTC","theme":"dark"}'),
      success({ timeZone: 'UTC' }),
    );
  });

  const corruptDocuments = new Map([
    ['rejects text that is not JSON', '{timeZone'],
    ['rejects an empty text', ''],
    ['rejects a JSON value that is not an object', '"UTC"'],
    ['rejects JSON null', 'null'],
    ['rejects a missing time zone', '{}'],
    ['rejects a time zone that is not text', '{"timeZone":2}'],
    ['rejects an unknown time zone', '{"timeZone":"Mars/Olympus"}'],
  ]);

  for (const [behaviour, settings] of corruptDocuments) {
    it(behaviour, () => {
      assert.deepStrictEqual(parseStoredPreferences(settings), INVALID_STORED);
    });
  }
});

describe('when preferences are written', () => {
  it('stores them as a JSON object', () => {
    assert.equal(serializePreferences({ timeZone: 'UTC' }), '{"timeZone":"UTC"}');
  });

  it('refuses to store an unknown time zone', () => {
    assert.throws(() => serializePreferences({ timeZone: 'Mars/Olympus' }), { name: 'ZodError' });
  });
});
