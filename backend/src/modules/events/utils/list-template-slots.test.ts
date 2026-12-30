import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { EventFrequency } from '../types';
import { listTemplateSlots } from './list-template-slots';

/** Describes one series and the window its slots are listed for, as ISO instants. */
interface SlotCase {
  readonly frequency: EventFrequency;
  readonly startsAt: string;
  readonly repeatUntil?: string;
  readonly from: string;
  readonly to: string;
  readonly expected: readonly string[];
}

/** Lists a case's slots as ISO instants, so a failure shows readable dates. */
const listSlotTexts = ({
  frequency,
  startsAt,
  repeatUntil,
  from,
  to,
}: SlotCase): readonly string[] =>
  listTemplateSlots({
    template: {
      frequency,
      startsAt: new Date(startsAt),
      repeatUntil: repeatUntil === undefined ? null : new Date(repeatUntil),
    },
    from: new Date(from),
    to: new Date(to),
  }).map((slot) => slot.toISOString());

describe('when listing the slots of a series', () => {
  const cases = new Map<string, SlotCase>([
    [
      'repeats every day at the same UTC time',
      {
        frequency: EventFrequency.Daily,
        startsAt: '2026-03-28T09:30:00.000Z',
        from: '2026-03-28T00:00:00.000Z',
        to: '2026-03-31T00:00:00.000Z',
        expected: [
          '2026-03-28T09:30:00.000Z',
          '2026-03-29T09:30:00.000Z',
          '2026-03-30T09:30:00.000Z',
        ],
      },
    ],
    [
      'repeats every seven days',
      {
        frequency: EventFrequency.Weekly,
        startsAt: '2026-12-21T09:00:00.000Z',
        from: '2026-12-21T00:00:00.000Z',
        to: '2027-01-12T00:00:00.000Z',
        expected: [
          '2026-12-21T09:00:00.000Z',
          '2026-12-28T09:00:00.000Z',
          '2027-01-04T09:00:00.000Z',
          '2027-01-11T09:00:00.000Z',
        ],
      },
    ],
    [
      'skips months without the 29th',
      {
        frequency: EventFrequency.Monthly,
        startsAt: '2027-01-29T10:00:00.000Z',
        from: '2027-01-01T00:00:00.000Z',
        to: '2027-04-01T00:00:00.000Z',
        expected: ['2027-01-29T10:00:00.000Z', '2027-03-29T10:00:00.000Z'],
      },
    ],
    [
      'skips months without the 30th',
      {
        frequency: EventFrequency.Monthly,
        startsAt: '2026-01-30T10:00:00.000Z',
        from: '2026-01-01T00:00:00.000Z',
        to: '2026-05-01T00:00:00.000Z',
        expected: [
          '2026-01-30T10:00:00.000Z',
          '2026-03-30T10:00:00.000Z',
          '2026-04-30T10:00:00.000Z',
        ],
      },
    ],
    [
      'skips months without the 31st and never moves to a shorter month end',
      {
        frequency: EventFrequency.Monthly,
        startsAt: '2026-01-31T23:30:00.000Z',
        from: '2026-01-01T00:00:00.000Z',
        to: '2026-08-01T00:00:00.000Z',
        expected: [
          '2026-01-31T23:30:00.000Z',
          '2026-03-31T23:30:00.000Z',
          '2026-05-31T23:30:00.000Z',
          '2026-07-31T23:30:00.000Z',
        ],
      },
    ],
    [
      'repeats 29 February only in leap years',
      {
        frequency: EventFrequency.Yearly,
        startsAt: '2024-02-29T12:00:00.000Z',
        from: '2024-01-01T00:00:00.000Z',
        to: '2033-01-01T00:00:00.000Z',
        expected: [
          '2024-02-29T12:00:00.000Z',
          '2028-02-29T12:00:00.000Z',
          '2032-02-29T12:00:00.000Z',
        ],
      },
    ],
    [
      'repeats an ordinary date every year',
      {
        frequency: EventFrequency.Yearly,
        startsAt: '2026-06-15T12:00:00.000Z',
        from: '2026-01-01T00:00:00.000Z',
        to: '2029-01-01T00:00:00.000Z',
        expected: [
          '2026-06-15T12:00:00.000Z',
          '2027-06-15T12:00:00.000Z',
          '2028-06-15T12:00:00.000Z',
        ],
      },
    ],
    [
      'excludes a slot exactly at the end of the repeat',
      {
        frequency: EventFrequency.Daily,
        startsAt: '2026-05-01T08:00:00.000Z',
        repeatUntil: '2026-05-03T08:00:00.000Z',
        from: '2026-05-01T00:00:00.000Z',
        to: '2026-05-10T00:00:00.000Z',
        expected: ['2026-05-01T08:00:00.000Z', '2026-05-02T08:00:00.000Z'],
      },
    ],
    [
      'includes a slot just before the end of the repeat',
      {
        frequency: EventFrequency.Daily,
        startsAt: '2026-05-01T08:00:00.000Z',
        repeatUntil: '2026-05-02T08:00:00.001Z',
        from: '2026-05-01T00:00:00.000Z',
        to: '2026-05-10T00:00:00.000Z',
        expected: ['2026-05-01T08:00:00.000Z', '2026-05-02T08:00:00.000Z'],
      },
    ],
    [
      'lists nothing for a window before the series starts',
      {
        frequency: EventFrequency.Daily,
        startsAt: '2026-05-10T08:00:00.000Z',
        from: '2026-05-01T00:00:00.000Z',
        to: '2026-05-05T00:00:00.000Z',
        expected: [],
      },
    ],
    [
      'includes a slot at the window start and excludes one at the window end',
      {
        frequency: EventFrequency.Daily,
        startsAt: '2026-05-01T08:00:00.000Z',
        from: '2026-05-03T08:00:00.000Z',
        to: '2026-05-05T08:00:00.000Z',
        expected: ['2026-05-03T08:00:00.000Z', '2026-05-04T08:00:00.000Z'],
      },
    ],
    [
      'resumes a monthly series from its template start, not from the previous slot',
      {
        frequency: EventFrequency.Monthly,
        startsAt: '2026-01-31T10:00:00.000Z',
        from: '2026-04-01T00:00:00.000Z',
        to: '2026-06-01T00:00:00.000Z',
        expected: ['2026-05-31T10:00:00.000Z'],
      },
    ],
  ]);

  for (const [behaviour, slotCase] of cases) {
    it(behaviour, () => {
      assert.deepStrictEqual(listSlotTexts(slotCase), slotCase.expected);
    });
  }
});
