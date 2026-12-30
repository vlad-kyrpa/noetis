import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { toIsoDate } from '../../../common/regional/iso-date-fixtures';
import { Weekday } from '../../../common/regional/types';
import { CalendarPeriodKind } from '../types';
import type { CalendarSelection } from '../types';
import {
  createCalendarPath,
  createSavedEventPath,
  readCalendarSelection,
  resolveNewEventDefaults,
} from './calendar-url';

const TODAY = toIsoDate('2026-11-04');

/** The two parameters of a calendar URL. */
interface ReadWeekParams {
  readonly dateParam: string | null;
  readonly tagsParam: string | null;
}

// Reads a week URL's parameters in a Monday-first region.
const readWeek = ({ dateParam, tagsParam }: ReadWeekParams): CalendarSelection =>
  readCalendarSelection({
    dateParam,
    firstDayOfWeek: Weekday.Monday,
    kind: CalendarPeriodKind.Week,
    tagsParam,
    today: TODAY,
  });

/** Protects the calendar state kept in the URL. */
describe('when reading the calendar URL', () => {
  it('opens the week of the named day with its tags', () => {
    assert.deepEqual(readWeek({ dateParam: '2026-10-01', tagsParam: 'work,home' }), {
      date: '2026-10-01',
      period: { anchor: '2026-09-28', kind: CalendarPeriodKind.Week },
      tags: ['work', 'home'],
    });
  });

  for (const [name, dateParam] of new Map([
    ['no date', null],
    ['an impossible date', '2026-02-30'],
  ])) {
    it(`opens today for ${name}`, () => {
      assert.equal(readWeek({ dateParam, tagsParam: null }).date, TODAY);
    });
  }

  it('normalizes the tags and drops blank and repeated ones', () => {
    assert.deepEqual(readWeek({ dateParam: null, tagsParam: ' Work,,work , Дім' }).tags, [
      'work',
      'дім',
    ]);
  });

  it('writes the date and tags back', () => {
    const path = createCalendarPath({
      date: TODAY,
      kind: CalendarPeriodKind.Month,
      tags: ['work', 'home'],
    });

    assert.equal(path, '/calendar/month?date=2026-11-04&tags=work%2Chome');
  });

  it('leaves tags out when none are selected', () => {
    const path = createCalendarPath({ date: TODAY, kind: CalendarPeriodKind.Week, tags: [] });

    assert.equal(path, '/calendar/week?date=2026-11-04');
  });
});

/** Protects where a save leads, since a series edit may replace the event's id. */
describe('when an event was saved', () => {
  const saved = { startsAt: '2026-12-31T23:30:00.000Z', timeZone: 'Asia/Tokyo' };

  it('returns to the same view and tags on the local day the event starts', () => {
    const path = createSavedEventPath({
      ...saved,
      returnTo: '/calendar/month?date=2026-11-04&tags=work',
    });

    assert.equal(path, '/calendar/month?date=2027-01-01&tags=work');
  });

  for (const [name, returnTo] of new Map([
    ['without a list to return to', null],
    ['opened from another page', '/calendar/new'],
  ])) {
    it(`opens the week of the event ${name}`, () => {
      const path = createSavedEventPath({ ...saved, returnTo });

      assert.equal(path, '/calendar/week?date=2027-01-01');
    });
  }
});

/** Protects what + prefills from the list it was pressed on. */
describe('when starting a new event', () => {
  const cases = new Map([
    [
      'uses today and the filter tags when the list shows today',
      ['/calendar/week?date=2026-11-02&tags=work', { date: '2026-11-04', tags: ['work'] }],
    ],
    [
      'uses the first listed day when the list does not show today',
      ['/calendar/month?date=2027-03-15', { date: '2027-03-01', tags: [] }],
    ],
    ['uses today from a list without a date', ['/calendar/week', { date: '2026-11-04', tags: [] }]],
    ['uses today from another page', ['/calendar/new', { date: '2026-11-04', tags: [] }]],
    ['uses today when opened directly', [null, { date: '2026-11-04', tags: [] }]],
  ] as const);

  for (const [behaviour, [returnTo, expected]] of cases) {
    it(behaviour, () => {
      const defaults = resolveNewEventDefaults({
        firstDayOfWeek: Weekday.Monday,
        returnTo,
        today: TODAY,
      });

      assert.deepEqual(defaults, expected);
    });
  }
});
