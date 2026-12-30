import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { EventFrequency } from '../types';
import type { EventInput } from '../types';
import { validateEventInput } from './validators';

const EARLIEST_REPEAT_START = new Date('2016-11-04T00:00:00.000Z');
const INPUT: EventInput = {
  description: null,
  endsAt: '2026-11-04T10:00:00.000Z',
  repeat: null,
  startsAt: '2026-11-04T09:00:00.000Z',
  tags: [],
  title: 'Standup',
};

// The fields a form value is refused on.
const listRefusedFields = (changes: Partial<EventInput>): readonly string[] =>
  Object.keys(
    validateEventInput({
      earliestRepeatStart: EARLIEST_REPEAT_START,
      input: { ...INPUT, ...changes },
    }),
  );

// An endless series of the given frequency.
const repeating = (frequency: EventFrequency) => ({ frequency, until: null });

/** Protects the form's copy of the backend rules, so a refused event is never sent. */
describe('when checking an event before saving', () => {
  it('accepts a complete event', () => {
    assert.deepEqual(listRefusedFields({}), []);
  });

  const refusals = new Map<string, [Partial<EventInput>, string]>([
    ['a blank title', [{ title: '  ' }, 'title']],
    ['a missing start', [{ startsAt: '' }, 'startsAt']],
    ['a missing end', [{ endsAt: '' }, 'endsAt']],
    ['an end equal to the start', [{ endsAt: INPUT.startsAt }, 'endsAt']],
    ['an end before the start', [{ endsAt: '2026-11-04T08:00:00.000Z' }, 'endsAt']],
    [
      'a series ending where it starts',
      [{ repeat: { frequency: EventFrequency.Daily, until: INPUT.startsAt } }, 'until'],
    ],
    [
      'a series with an unreadable last day',
      [{ repeat: { frequency: EventFrequency.Daily, until: '' } }, 'until'],
    ],
    [
      'a series starting over ten years ago',
      [
        {
          endsAt: '2016-11-03T10:00:00.000Z',
          repeat: repeating(EventFrequency.Daily),
          startsAt: '2016-11-03T09:00:00.000Z',
        },
        'startsAt',
      ],
    ],
  ]);

  for (const [name, [changes, field]] of refusals) {
    it(`refuses ${name}`, () => {
      assert.deepEqual(listRefusedFields(changes), [field]);
    });
  }

  it('accepts an old one-time event', () => {
    const changes = { endsAt: '2000-01-01T10:00:00.000Z', startsAt: '2000-01-01T09:00:00.000Z' };

    assert.deepEqual(listRefusedFields(changes), []);
  });

  // The longest block of each frequency, and one minute more.
  const limits: Readonly<Record<EventFrequency, readonly [string, string]>> = {
    [EventFrequency.Daily]: ['2026-11-05T09:00:00.000Z', '2026-11-05T09:01:00.000Z'],
    [EventFrequency.Weekly]: ['2026-11-11T09:00:00.000Z', '2026-11-11T09:01:00.000Z'],
    [EventFrequency.Monthly]: ['2026-12-02T09:00:00.000Z', '2026-12-02T09:01:00.000Z'],
    [EventFrequency.Yearly]: ['2027-11-04T09:00:00.000Z', '2027-11-04T09:01:00.000Z'],
  };

  for (const frequency of Object.values(EventFrequency)) {
    const [longestEnd, tooLateEnd] = limits[frequency];
    const repeat = repeating(frequency);

    it(`accepts the longest ${frequency} block`, () => {
      assert.deepEqual(listRefusedFields({ endsAt: longestEnd, repeat }), []);
    });

    it(`refuses a longer ${frequency} block`, () => {
      assert.deepEqual(listRefusedFields({ endsAt: tooLateEnd, repeat }), ['endsAt']);
    });
  }
});
