import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { isKnownTimeZone, listTimeZoneOptions } from './time-zones';

describe('when a time zone name is checked', () => {
  const cases = new Map([
    ['accepts an area and city name', { timeZone: 'Europe/Berlin', isKnown: true }],
    ['accepts UTC', { timeZone: 'UTC', isKnown: true }],
    ['rejects a name no zone has', { timeZone: 'Mars/Olympus', isKnown: false }],
    ['rejects an empty name', { timeZone: '', isKnown: false }],
    ['rejects a fixed offset', { timeZone: '+02:00', isKnown: false }],
  ]);

  for (const [behaviour, { timeZone, isKnown }] of cases) {
    it(behaviour, () => {
      assert.equal(isKnownTimeZone(timeZone), isKnown);
    });
  }
});

describe('when the time zone choices are listed', () => {
  it('adds a current zone the browser does not list, in order', () => {
    const options = listTimeZoneOptions({
      currentTimeZone: 'UTC',
      supportedTimeZones: ['Africa/Cairo', 'Zulu'],
    });

    assert.deepStrictEqual(options, ['Africa/Cairo', 'UTC', 'Zulu']);
  });

  it('does not repeat a current zone the browser lists', () => {
    const options = listTimeZoneOptions({
      currentTimeZone: 'Africa/Cairo',
      supportedTimeZones: ['Africa/Cairo', 'Asia/Tokyo'],
    });

    assert.deepStrictEqual(options, ['Africa/Cairo', 'Asia/Tokyo']);
  });
});
