import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { toIsoDate } from '../../../common/regional/iso-date-fixtures';
import { EventFrequency, EventScope } from '../types';
import type { CalendarEvent, EventDraft } from '../types';
import {
  createEventDraft,
  createNewEventDraft,
  hasEventDraftChanges,
  listSaveScopes,
  resolveEarliestRepeatStart,
  toEventInput,
  toEventUpdate,
} from './event-draft';
import { createCalendarEvent } from './event-fixtures';

const TIME_ZONE = 'Europe/Kyiv';
const ONE_TIME_EVENT = createCalendarEvent({ description: 'Daily sync', tags: ['work'] });
const SERIES_EVENT = createCalendarEvent({
  repeat: { frequency: EventFrequency.Weekly, until: '2026-11-30T22:00:00.000Z' },
});

/** A saved event and the fields a user changed. */
interface EditDraftParams {
  readonly changes: Partial<EventDraft>;
  readonly event: CalendarEvent;
}

// The draft of a saved event with some fields changed, as a user would leave the form.
const editDraft = ({ changes, event }: EditDraftParams): EventDraft => ({
  ...createEventDraft({ event, timeZone: TIME_ZONE }),
  ...changes,
});

/** Protects the form values, which are local to the regional time zone. */
describe('when opening the event form', () => {
  it('shows a saved series in local time with its inclusive last day', () => {
    assert.deepEqual(createEventDraft({ event: SERIES_EVENT, timeZone: TIME_ZONE }), {
      description: '',
      endDate: '2026-11-04',
      endTime: '12:00',
      frequency: EventFrequency.Weekly,
      lastDay: '2026-11-30',
      startDate: '2026-11-04',
      startTime: '11:00',
      tagsText: '',
      title: 'Standup',
    });
  });

  it('starts a new one-time event on the chosen day with its tags', () => {
    const draft = createNewEventDraft({ date: toIsoDate('2026-11-04'), tags: ['work', 'home'] });

    assert.deepEqual(draft, {
      description: '',
      endDate: '2026-11-04',
      endTime: '10:00',
      frequency: null,
      lastDay: '',
      startDate: '2026-11-04',
      startTime: '09:00',
      tagsText: 'work, home',
      title: '',
    });
  });
});

/** Protects what a submitted form is saved as. */
describe('when saving the event form', () => {
  it('sends trimmed text, unique tags and UTC instants', () => {
    const draft = editDraft({
      changes: {
        description: '  Notes  ',
        endTime: '13:00',
        startTime: '12:00',
        tagsText: 'Work, work, home',
        title: '  Review ',
      },
      event: SERIES_EVENT,
    });

    assert.deepEqual(toEventInput({ draft, savedEvent: null, timeZone: TIME_ZONE }), {
      description: 'Notes',
      endsAt: '2026-11-04T11:00:00.000Z',
      repeat: { frequency: EventFrequency.Weekly, until: '2026-11-30T22:00:00.000Z' },
      startsAt: '2026-11-04T10:00:00.000Z',
      tags: ['work', 'home'],
      title: 'Review',
    });
  });

  it('sends no description and no repeat when both are blank', () => {
    const draft = editDraft({
      changes: { description: ' ', frequency: null },
      event: SERIES_EVENT,
    });
    const input = toEventInput({ draft, savedEvent: null, timeZone: TIME_ZONE });

    assert.deepEqual([input.description, input.repeat], [null, null]);
  });

  it('repeats without end when the last day is blank', () => {
    const draft = editDraft({ changes: { lastDay: '' }, event: SERIES_EVENT });
    const input = toEventInput({ draft, savedEvent: null, timeZone: TIME_ZONE });

    assert.deepEqual(input.repeat, { frequency: EventFrequency.Weekly, until: null });
  });

  for (const [name, changes] of new Map<string, Partial<EventDraft>>([
    ['date', { startDate: '' }],
    ['time', { startTime: '' }],
  ])) {
    it(`marks a start with a blank ${name} as missing`, () => {
      const draft = editDraft({ changes, event: SERIES_EVENT });

      assert.equal(toEventInput({ draft, savedEvent: null, timeZone: TIME_ZONE }).startsAt, '');
    });
  }

  it('marks an unreadable last day as invalid rather than endless', () => {
    const draft = editDraft({ changes: { lastDay: '20260-01-01' }, event: SERIES_EVENT });
    const input = toEventInput({ draft, savedEvent: null, timeZone: TIME_ZONE });

    assert.equal(input.repeat?.until, '');
  });

  it('keeps the second occurrence of a repeated time that was not edited', () => {
    const event = createCalendarEvent({
      endsAt: '2026-10-25T01:45:00.000Z',
      startsAt: '2026-10-25T01:30:00.000Z',
    });
    const draft = editDraft({ changes: { title: 'Renamed' }, event });
    const input = toEventInput({ draft, savedEvent: event, timeZone: TIME_ZONE });

    assert.deepEqual([input.startsAt, input.endsAt], [event.startsAt, event.endsAt]);
  });

  for (const [name, changes] of new Map<string, Partial<EventDraft>>([
    ['the title changes', { title: 'Renamed' }],
    ['the start moves earlier', { startTime: '08:00' }],
    ['the start moves later', { endTime: '23:30', startTime: '23:00' }],
  ])) {
    it(`repeats through the shown last day of a split series when ${name}`, () => {
      const event = createCalendarEvent({
        repeat: { frequency: EventFrequency.Daily, until: '2026-11-06T09:00:00.001Z' },
      });
      const draft = editDraft({ changes, event });
      const input = toEventInput({ draft, savedEvent: event, timeZone: TIME_ZONE });

      assert.equal(draft.lastDay, '2026-11-06');
      assert.equal(input.repeat?.until, '2026-11-06T22:00:00.000Z');
    });
  }

  it('converts a changed start of a saved event', () => {
    const draft = editDraft({ changes: { startTime: '10:00' }, event: SERIES_EVENT });
    const input = toEventInput({ draft, savedEvent: SERIES_EVENT, timeZone: TIME_ZONE });

    assert.equal(input.startsAt, '2026-11-04T08:00:00.000Z');
  });

  it('leaves the repeat rule out when only one day changes', () => {
    const input = toEventInput({
      draft: editDraft({ changes: {}, event: SERIES_EVENT }),
      savedEvent: SERIES_EVENT,
      timeZone: TIME_ZONE,
    });
    const { repeat, ...details } = input;

    assert.deepEqual(toEventUpdate({ input, scope: EventScope.One }), {
      event: details,
      scope: EventScope.One,
    });
    assert.deepEqual(toEventUpdate({ input, scope: EventScope.ThisAndLater }), {
      event: { ...details, repeat },
      scope: EventScope.ThisAndLater,
    });
  });
});

/** Protects whether Save is offered. */
describe('when comparing the form with the saved event', () => {
  it('ignores whitespace, tag case and tag order', () => {
    const event = createCalendarEvent({ tags: ['home', 'work'] });
    const draft = editDraft({ changes: { tagsText: 'Work, Home', title: ' Standup ' }, event });

    assert.equal(hasEventDraftChanges({ draft, event, timeZone: TIME_ZONE }), false);
  });

  const changes: Readonly<Record<keyof EventDraft, string>> = {
    description: 'Other',
    endDate: '2026-11-05',
    endTime: '13:00',
    frequency: EventFrequency.Daily,
    lastDay: '2026-12-31',
    startDate: '2026-11-03',
    startTime: '10:00',
    tagsText: 'other',
    title: 'Other',
  };

  for (const [field, value] of Object.entries(changes)) {
    it(`sees a changed ${field}`, () => {
      const draft = editDraft({ changes: { [field]: value }, event: SERIES_EVENT });

      assert.equal(hasEventDraftChanges({ draft, event: SERIES_EVENT, timeZone: TIME_ZONE }), true);
    });
  }
});

/** Protects which scopes a save may use. */
describe('when choosing what a save applies to', () => {
  const cases = new Map([
    ['only the event when it stays one-time', [ONE_TIME_EVENT, {}, [EventScope.One]]],
    [
      'this and later when a one-time event starts repeating',
      [ONE_TIME_EVENT, { frequency: EventFrequency.Daily }, [EventScope.ThisAndLater]],
    ],
    [
      'either scope when the repeat rule is unchanged',
      [SERIES_EVENT, { title: 'Other' }, [EventScope.One, EventScope.ThisAndLater]],
    ],
    [
      'only this and later when the frequency changes',
      [SERIES_EVENT, { frequency: EventFrequency.Daily }, [EventScope.ThisAndLater]],
    ],
    [
      'only this and later when the last day changes',
      [SERIES_EVENT, { lastDay: '' }, [EventScope.ThisAndLater]],
    ],
    [
      'only this and later when the repeat ends',
      [SERIES_EVENT, { frequency: null }, [EventScope.ThisAndLater]],
    ],
  ] as const);

  for (const [behaviour, [event, edits, expected]] of cases) {
    it(`offers ${behaviour}`, () => {
      const draft = editDraft({ changes: edits, event });

      assert.deepEqual(listSaveScopes({ draft, event, timeZone: TIME_ZONE }), expected);
    });
  }
});

/** Protects the form's copy of the ten year limit on new series. */
describe('when finding the earliest start of a series', () => {
  it('is the local midnight ten years before today', () => {
    const earliest = resolveEarliestRepeatStart({
      timeZone: TIME_ZONE,
      today: toIsoDate('2026-11-04'),
    });

    assert.equal(earliest.toISOString(), '2016-11-03T22:00:00.000Z');
  });

  it('moves to 1 March when ten years earlier has no 29 February', () => {
    const earliest = resolveEarliestRepeatStart({
      timeZone: 'UTC',
      today: toIsoDate('2028-02-29'),
    });

    assert.equal(earliest.toISOString(), '2018-03-01T00:00:00.000Z');
  });
});
