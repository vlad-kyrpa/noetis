import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { toIsoDate } from '../../../common/regional/iso-date-fixtures';
import { PeriodDirection } from '../../../common/regional/types';
import { CalendarPeriodKind } from '../types';
import type { CalendarPeriod } from '../types';
import {
  formatCalendarPeriodTitle,
  listPeriodDays,
  shiftCalendarPeriod,
  toEventListQuery,
} from './calendar-periods';

const MILLISECONDS_PER_DAY = 86_400_000;
const WEEK: CalendarPeriod = { anchor: toIsoDate('2026-11-02'), kind: CalendarPeriodKind.Week };
const MONTH: CalendarPeriod = { anchor: toIsoDate('2026-10-01'), kind: CalendarPeriodKind.Month };

/** Protects which days a calendar period lists and asks the backend for. */
describe('when a calendar period is open', () => {
  it('lists all seven days of a week', () => {
    assert.deepEqual(listPeriodDays(WEEK), [
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
      '2026-11-08',
    ]);
  });

  it('lists every day of a month', () => {
    const days = listPeriodDays(MONTH);

    assert.deepEqual([days.length, days[0], days.at(-1)], [31, '2026-10-01', '2026-10-31']);
  });

  it('steps to the neighbouring period', () => {
    const next = shiftCalendarPeriod({ direction: PeriodDirection.Next, period: MONTH });
    const previous = shiftCalendarPeriod({ direction: PeriodDirection.Previous, period: WEEK });

    assert.deepEqual(next, { anchor: '2026-11-01', kind: CalendarPeriodKind.Month });
    assert.deepEqual(previous, { anchor: '2026-10-26', kind: CalendarPeriodKind.Week });
  });

  it('asks from the first local midnight up to the one after the last day', () => {
    const query = toEventListQuery({ period: WEEK, tags: ['work'], timeZone: 'Asia/Tokyo' });

    assert.deepEqual(query, {
      from: '2026-11-01T15:00:00.000Z',
      tags: ['work'],
      to: '2026-11-08T15:00:00.000Z',
    });
  });

  it('keeps a month with a repeated hour within the 32 day limit', () => {
    const query = toEventListQuery({ period: MONTH, tags: [], timeZone: 'Europe/Kyiv' });
    const dayCount = (Date.parse(query.to) - Date.parse(query.from)) / MILLISECONDS_PER_DAY;

    assert.ok(dayCount > 31 && dayCount <= 32, `${dayCount} days`);
  });

  it('names a week by its range and a month by its name', () => {
    assert.equal(
      formatCalendarPeriodTitle({ locale: 'en-GB', period: WEEK }),
      '2\u2009–\u20098 Nov 2026',
    );
    assert.equal(formatCalendarPeriodTitle({ locale: 'en-GB', period: MONTH }), 'October 2026');
  });
});
