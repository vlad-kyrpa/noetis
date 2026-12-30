import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { toIsoDate } from '../../../common/regional/iso-date-fixtures';
import type { CalendarEvent } from '../types';
import { createCalendarEvent } from './event-fixtures';
import { formatEventTime, groupEventsByDay } from './group-events-by-day';

const DAYS = ['2026-11-03', '2026-11-04', '2026-11-05'].map(toIsoDate);

/** The events to group and the zone to group them in. */
interface ListIdsByDayParams {
  readonly events: readonly CalendarEvent[];
  readonly timeZone?: string;
}

/** UTC minutes, written as `YYYY-MM-DDTHH:mm`. */
interface EventBetweenParams {
  readonly from: string;
  readonly until: string;
}

// The ids each listed day shows, in order.
const listIdsByDay = ({
  events,
  timeZone = 'UTC',
}: ListIdsByDayParams): readonly (readonly string[])[] =>
  groupEventsByDay({ days: DAYS, events, locale: 'en-GB', timeZone }).map((day) =>
    day.events.map((event) => event.id),
  );

// An event covering the given UTC minutes.
const eventBetween = ({ from, until }: EventBetweenParams): CalendarEvent =>
  createCalendarEvent({ endsAt: `${until}:00.000Z`, startsAt: `${from}:00.000Z` });

/** Protects which local day each event is listed under. */
describe('when grouping events by day', () => {
  it('lists every day, also without events', () => {
    const days = groupEventsByDay({ days: DAYS, events: [], locale: 'en-GB', timeZone: 'UTC' });

    assert.deepEqual(days, [
      { date: '2026-11-03', events: [], label: 'Tuesday 3 Nov' },
      { date: '2026-11-04', events: [], label: 'Wednesday 4 Nov' },
      { date: '2026-11-05', events: [], label: 'Thursday 5 Nov' },
    ]);
  });

  const cases = new Map([
    ['under one day', ['2026-11-04T09:00', '2026-11-04T10:00', [[], ['event-1'], []]]],
    [
      'under both days it crosses',
      ['2026-11-04T23:00', '2026-11-05T01:00', [[], ['event-1'], ['event-1']]],
    ],
    [
      'not under the day it ends at 00:00',
      ['2026-11-04T23:00', '2026-11-05T00:00', [[], ['event-1'], []]],
    ],
    [
      'only under the day it starts at 00:00',
      ['2026-11-04T00:00', '2026-11-04T01:00', [[], ['event-1'], []]],
    ],
    [
      'under every day it spans',
      ['2026-11-01T00:00', '2026-11-09T00:00', [['event-1'], ['event-1'], ['event-1']]],
    ],
  ] as const);

  for (const [behaviour, [from, until, expected]] of cases) {
    it(`puts an event ${behaviour}`, () => {
      assert.deepEqual(listIdsByDay({ events: [eventBetween({ from, until })] }), expected);
    });
  }

  it('uses the local day, not the UTC one', () => {
    const event = eventBetween({ from: '2026-11-03T20:00', until: '2026-11-03T21:00' });

    assert.deepEqual(listIdsByDay({ events: [event], timeZone: 'Asia/Tokyo' }), [
      [],
      ['event-1'],
      [],
    ]);
  });

  it('keeps the order the events came in', () => {
    const first = eventBetween({ from: '2026-11-04T08:00', until: '2026-11-04T12:00' });
    const second = {
      ...eventBetween({ from: '2026-11-04T09:00', until: '2026-11-04T10:00' }),
      id: 'event-2',
    };

    assert.deepEqual(listIdsByDay({ events: [first, second] }), [[], ['event-1', 'event-2'], []]);
  });
});

/** Protects the time shown on an event row. */
describe('when showing the time of an event', () => {
  it('shows only times for an event within one local day', () => {
    const time = formatEventTime({
      endsAt: '2026-11-04T10:30:00.000Z',
      locale: 'en-GB',
      startsAt: '2026-11-04T09:00:00.000Z',
      timeZone: 'Europe/Kyiv',
    });

    assert.equal(time, '11:00–12:30');
  });

  it('adds the dates for an event reaching another day', () => {
    const time = formatEventTime({
      endsAt: '2026-11-05T01:00:00.000Z',
      locale: 'en-GB',
      startsAt: '2026-11-04T23:00:00.000Z',
      timeZone: 'UTC',
    });

    assert.equal(time, '4 Nov, 23:00\u2009–\u20095 Nov, 01:00');
  });
});
