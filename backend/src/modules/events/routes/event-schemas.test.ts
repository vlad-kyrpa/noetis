import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  createEventInputSchema,
  createEventUpdateSchema,
  eventRangeSchema,
  removeEventSchema,
} from './event-schemas';

const NOW = new Date('2026-06-15T12:00:00.000Z');
/** Gives every schema the same fixed clock. */
const readNow = (): Date => NOW;

/** Builds a valid one-time event body that each case breaks in one way. */
const createEventBody = (
  overrides: Readonly<Record<string, unknown>> = {},
): Readonly<Record<string, unknown>> => ({
  title: 'Standup',
  description: null,
  tags: [],
  startsAt: '2026-06-20T09:00:00.000Z',
  endsAt: '2026-06-20T10:00:00.000Z',
  repeat: null,
  ...overrides,
});

/** Says whether the create body passes validation. */
const isAcceptedEvent = (body: unknown): boolean =>
  createEventInputSchema(readNow).safeParse(body).success;

describe('when validating a new event', () => {
  it('reads instants as dates, trims text and normalizes tags', () => {
    const body = createEventBody({
      title: '  Standup  ',
      description: '   ',
      tags: ['Work', 'work '],
      repeat: { frequency: 'weekly', until: '2026-09-01T00:00:00.000Z' },
    });

    const parsed = createEventInputSchema(readNow).parse(body);

    assert.deepStrictEqual(parsed, {
      title: 'Standup',
      description: null,
      tags: ['work'],
      startsAt: new Date('2026-06-20T09:00:00.000Z'),
      endsAt: new Date('2026-06-20T10:00:00.000Z'),
      repeat: { frequency: 'weekly', until: new Date('2026-09-01T00:00:00.000Z') },
    });
  });

  const rejectedBodies = new Map<string, Readonly<Record<string, unknown>>>([
    ['rejects a blank title', { title: '  ' }],
    ['rejects an end equal to the start', { endsAt: '2026-06-20T09:00:00.000Z' }],
    ['rejects an end before the start', { endsAt: '2026-06-20T08:59:59.999Z' }],
    ['rejects an instant without a time', { startsAt: '2026-06-20' }],
    ['rejects an instant outside UTC', { startsAt: '2026-06-20T09:00:00+02:00' }],
    ['rejects a missing repeat', { repeat: undefined }],
    ['rejects an unknown frequency', { repeat: { frequency: 'hourly', until: null } }],
    ['rejects a repeat without a last instant field', { repeat: { frequency: 'daily' } }],
    [
      'rejects a repeat ending at its start',
      { repeat: { frequency: 'daily', until: '2026-06-20T09:00:00.000Z' } },
    ],
    [
      'rejects a repeating start more than ten years ago',
      {
        startsAt: '2016-06-15T11:59:59.999Z',
        endsAt: '2016-06-15T13:00:00.000Z',
        repeat: { frequency: 'yearly', until: null },
      },
    ],
  ]);

  for (const [behaviour, overrides] of rejectedBodies) {
    it(behaviour, () => {
      assert.equal(isAcceptedEvent(createEventBody(overrides)), false);
    });
  }

  it('accepts a repeating start exactly ten years ago', () => {
    const body = createEventBody({
      startsAt: '2016-06-15T12:00:00.000Z',
      endsAt: '2016-06-15T13:00:00.000Z',
      repeat: { frequency: 'yearly', until: null },
    });

    assert.equal(isAcceptedEvent(body), true);
  });

  it('accepts an old one-time event', () => {
    const body = createEventBody({
      startsAt: '2001-01-01T10:00:00.000Z',
      endsAt: '2001-01-01T11:00:00.000Z',
    });

    assert.equal(isAcceptedEvent(body), true);
  });

  it('accepts a one-time event of several years', () => {
    assert.equal(isAcceptedEvent(createEventBody({ endsAt: '2030-01-01T00:00:00.000Z' })), true);
  });

  const periodEnds = new Map([
    ['daily', ['2026-06-21T09:00:00.000Z', '2026-06-21T09:00:00.001Z']],
    ['weekly', ['2026-06-27T09:00:00.000Z', '2026-06-27T09:00:00.001Z']],
    ['monthly', ['2026-07-18T09:00:00.000Z', '2026-07-18T09:00:00.001Z']],
    ['yearly', ['2027-06-20T09:00:00.000Z', '2027-06-20T09:00:00.001Z']],
  ]);

  for (const [frequency, [longestEnd, tooLongEnd]] of periodEnds) {
    const repeat = { frequency, until: null };

    it(`accepts a ${frequency} block as long as its period`, () => {
      assert.equal(isAcceptedEvent(createEventBody({ endsAt: longestEnd, repeat })), true);
    });

    it(`rejects a ${frequency} block longer than its period`, () => {
      assert.equal(isAcceptedEvent(createEventBody({ endsAt: tooLongEnd, repeat })), false);
    });
  }
});

describe('when validating an event change', () => {
  /** Says whether the update body passes validation. */
  const isAcceptedChange = (body: unknown): boolean =>
    createEventUpdateSchema(readNow).safeParse(body).success;

  it('accepts a one-day change without a repeat', () => {
    const body = { scope: 'one', event: createEventBody({ repeat: undefined }) };

    assert.equal(isAcceptedChange(body), true);
  });

  it('accepts a later change that ends the repeat', () => {
    assert.equal(isAcceptedChange({ scope: 'thisAndLater', event: createEventBody() }), true);
  });

  const rejectedChanges = new Map<string, unknown>([
    ['rejects an unknown scope', { scope: 'all', event: createEventBody() }],
    [
      'rejects a later change without a repeat',
      { scope: 'thisAndLater', event: createEventBody({ repeat: undefined }) },
    ],
    [
      'rejects a one-day change ending at its start',
      { scope: 'one', event: createEventBody({ endsAt: '2026-06-20T09:00:00.000Z' }) },
    ],
    [
      'rejects a later change with a block longer than its period',
      {
        scope: 'thisAndLater',
        event: createEventBody({
          endsAt: '2026-06-22T09:00:00.000Z',
          repeat: { frequency: 'daily', until: null },
        }),
      },
    ],
  ]);

  for (const [behaviour, body] of rejectedChanges) {
    it(behaviour, () => {
      assert.equal(isAcceptedChange(body), false);
    });
  }
});

describe('when validating a requested range', () => {
  const cases = new Map([
    ['accepts exactly 32 days', { to: '2026-07-03T00:00:00.000Z', isAccepted: true }],
    ['rejects more than 32 days', { to: '2026-07-03T00:00:00.001Z', isAccepted: false }],
    ['rejects an empty range', { to: '2026-06-01T00:00:00.000Z', isAccepted: false }],
    ['rejects a reversed range', { to: '2026-05-31T00:00:00.000Z', isAccepted: false }],
  ]);

  for (const [behaviour, { to, isAccepted }] of cases) {
    it(behaviour, () => {
      const range = { from: '2026-06-01T00:00:00.000Z', to };

      assert.equal(eventRangeSchema.safeParse(range).success, isAccepted);
    });
  }

  it('rejects a missing bound', () => {
    assert.equal(eventRangeSchema.safeParse({ from: '2026-06-01T00:00:00.000Z' }).success, false);
  });

  it('splits and normalizes the tags', () => {
    const query = {
      from: '2026-06-01T00:00:00.000Z',
      to: '2026-06-02T00:00:00.000Z',
      tags: 'Work,home',
    };

    assert.deepStrictEqual(eventRangeSchema.parse(query).tags, ['work', 'home']);
  });
});

describe('when validating a removal', () => {
  it('accepts both scopes', () => {
    const results = ['one', 'thisAndLater'].map(
      (scope) => removeEventSchema.safeParse({ scope }).success,
    );

    assert.deepStrictEqual(results, [true, true]);
  });

  it('rejects a missing scope', () => {
    assert.equal(removeEventSchema.safeParse({}).success, false);
  });
});
