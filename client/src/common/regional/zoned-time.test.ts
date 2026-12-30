import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import type { IsoDate } from './types';
import { readZonedDateTime, resolveZonedInstant, startOfZonedDay } from './zoned-time';

interface LocalCase {
  readonly date: string;
  readonly instant: string;
  readonly time: string;
  readonly timeZone: string;
}

// Kyiv jumps from 03:00 to 04:00 on 29 March 2026 and repeats 03:00–04:00 on 25 October 2026.
const EXACT_LOCAL_TIMES = new Map<string, LocalCase>([
  [
    'a UTC time',
    { date: '2026-05-01', instant: '2026-05-01T09:30', time: '09:30', timeZone: 'UTC' },
  ],
  [
    'a time just before clocks jump forward',
    { date: '2026-03-29', instant: '2026-03-29T00:59', time: '02:59', timeZone: 'Europe/Kyiv' },
  ],
  [
    'the first time after clocks jump forward',
    { date: '2026-03-29', instant: '2026-03-29T01:00', time: '04:00', timeZone: 'Europe/Kyiv' },
  ],
  [
    'a time just before the repeated hour',
    { date: '2026-10-25', instant: '2026-10-24T23:59', time: '02:59', timeZone: 'Europe/Kyiv' },
  ],
  [
    'a time just after the repeated hour',
    { date: '2026-10-25', instant: '2026-10-25T02:00', time: '04:00', timeZone: 'Europe/Kyiv' },
  ],
  [
    'a time on the previous UTC day',
    { date: '2026-05-01', instant: '2026-04-30T15:15', time: '00:15', timeZone: 'Asia/Tokyo' },
  ],
]);

// Reads an instant written to the minute, as the cases above state it.
const atUtc = (minute: string): Date => new Date(`${minute}:00.000Z`);

/** Protects what a typed local time is stored as, and what a stored instant is shown as. */
describe('when converting between local and UTC time', () => {
  for (const [name, { date, instant, time, timeZone }] of EXACT_LOCAL_TIMES) {
    it(`turns ${name} into its instant`, () => {
      const resolved = resolveZonedInstant({ date: date as IsoDate, time, timeZone });

      assert.deepEqual(resolved, atUtc(instant));
    });

    it(`shows ${name} back from its instant`, () => {
      assert.deepEqual(readZonedDateTime({ instant: atUtc(instant), timeZone }), { date, time });
    });
  }

  it('moves a time the clock skips forward by the length of the jump', () => {
    const date = '2026-03-29' as IsoDate;
    const resolved = resolveZonedInstant({ date, time: '03:30', timeZone: 'Europe/Kyiv' });

    assert.deepEqual(resolved, atUtc('2026-03-29T01:30'));
    assert.deepEqual(
      readZonedDateTime({ instant: atUtc('2026-03-29T01:30'), timeZone: 'Europe/Kyiv' }),
      {
        date,
        time: '04:30',
      },
    );
  });

  it('takes the earlier of the two instants of a repeated time', () => {
    const date = '2026-10-25' as IsoDate;
    const resolved = resolveZonedInstant({ date, time: '03:30', timeZone: 'Europe/Kyiv' });

    assert.deepEqual(resolved, atUtc('2026-10-25T00:30'));
  });

  it('shows both instants of a repeated time the same way', () => {
    const timeZone = 'Europe/Kyiv';
    const earlier = readZonedDateTime({ instant: atUtc('2026-10-25T00:30'), timeZone });
    const later = readZonedDateTime({ instant: atUtc('2026-10-25T01:30'), timeZone });

    assert.deepEqual(
      [earlier, later],
      [
        { date: '2026-10-25', time: '03:30' },
        { date: '2026-10-25', time: '03:30' },
      ],
    );
  });

  for (const time of ['', '9:30', '24:00', '12:60']) {
    it(`refuses "${time}" as a time of day`, () => {
      const date = '2026-05-01' as IsoDate;

      assert.equal(resolveZonedInstant({ date, time, timeZone: 'UTC' }), undefined);
    });
  }
});

/** Protects the day boundaries lists are queried and grouped by. */
describe('when finding the start of a local day', () => {
  const cases = new Map([
    ['the day clocks jump forward', ['2026-03-29', 'Europe/Kyiv', '2026-03-28T22:00']],
    ['the day after clocks jump forward', ['2026-03-30', 'Europe/Kyiv', '2026-03-29T21:00']],
    ['the day clocks fall back', ['2026-10-25', 'Europe/Kyiv', '2026-10-24T21:00']],
    ['the day after clocks fall back', ['2026-10-26', 'Europe/Kyiv', '2026-10-25T22:00']],
    ['a day whose midnight is skipped', ['2026-03-08', 'America/Havana', '2026-03-08T05:00']],
    ['a day whose midnight happens twice', ['2026-11-01', 'America/Havana', '2026-11-01T04:00']],
  ]);

  for (const [name, [date, timeZone, expected]] of cases) {
    it(`starts ${name} at its first instant`, () => {
      assert.deepEqual(startOfZonedDay({ date: date as IsoDate, timeZone }), atUtc(expected));
    });
  }
});
