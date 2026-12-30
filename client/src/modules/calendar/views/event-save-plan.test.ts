import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import type { HttpValidationIssues } from '../../../common/api/types';
import { fail } from '../../../common/result/result';
import type { Result } from '../../../common/result/types';
import { EventFrequency, EventScope } from '../types';
import type { CalendarEvent, EventDraft, EventSavePlan } from '../types';
import { createEventDraft, listDeleteScopes } from './event-draft';
import { createCalendarEvent } from './event-fixtures';
import { planEventSave } from './event-save-plan';

const TIME_ZONE = 'UTC';
const ONE_TIME_EVENT = createCalendarEvent();
const SERIES_EVENT = createCalendarEvent({
  repeat: { frequency: EventFrequency.Weekly, until: null },
});

/** A saved event and the fields a user changed. */
interface PlanEditParams {
  readonly changes: Partial<EventDraft>;
  readonly event: CalendarEvent;
}

// Plans saving an event after the user changed some fields.
const planEdit = ({
  changes,
  event,
}: PlanEditParams): Result<EventSavePlan, HttpValidationIssues> =>
  planEventSave({
    draft: { ...createEventDraft({ event, timeZone: TIME_ZONE }), ...changes },
    earliestRepeatStart: new Date('2016-01-01T00:00:00.000Z'),
    event,
    timeZone: TIME_ZONE,
  });

/** Protects what happens between pressing Save and sending the change. */
describe('when Save is pressed', () => {
  it('saves a one-time event without asking', () => {
    const planned = planEdit({ changes: { title: 'Other' }, event: ONE_TIME_EVENT });

    assert.deepEqual(planned.ok && [planned.value.scopes, planned.value.isScopeAsked], [
      [EventScope.One],
      false,
    ]);
  });

  it('turns a one-time event into a series without asking', () => {
    const planned = planEdit({
      changes: { frequency: EventFrequency.Daily },
      event: ONE_TIME_EVENT,
    });

    assert.deepEqual(planned.ok && [planned.value.scopes, planned.value.isScopeAsked], [
      [EventScope.ThisAndLater],
      false,
    ]);
  });

  it('asks which days of a series to change', () => {
    const planned = planEdit({ changes: { title: 'Other' }, event: SERIES_EVENT });

    assert.deepEqual(planned.ok && [planned.value.scopes, planned.value.isScopeAsked], [
      [EventScope.One, EventScope.ThisAndLater],
      true,
    ]);
  });

  it('still asks, offering only this and later, when the repeat rule changed', () => {
    const planned = planEdit({ changes: { frequency: null }, event: SERIES_EVENT });

    assert.deepEqual(planned.ok && [planned.value.scopes, planned.value.isScopeAsked], [
      [EventScope.ThisAndLater],
      true,
    ]);
  });

  it('keeps the typed event for the chosen scope', () => {
    const planned = planEdit({ changes: { title: 'Other' }, event: SERIES_EVENT });

    assert.equal(planned.ok && planned.value.input.title, 'Other');
  });

  it('explains a broken field before asking anything', () => {
    assert.deepEqual(
      planEdit({ changes: { title: ' ' }, event: SERIES_EVENT }),
      fail({ title: 'Enter an event title.' }),
    );
  });

  it('checks series rules when only a series change is possible', () => {
    const planned = planEdit({
      changes: {
        endDate: '2026-11-06',
        frequency: EventFrequency.Daily,
      },
      event: ONE_TIME_EVENT,
    });

    assert.deepEqual(planned, fail({ endsAt: 'A daily event can last at most 1 day.' }));
  });

  it('lets one day of a series outgrow the series block', () => {
    const planned = planEdit({ changes: { endDate: '2026-11-20' }, event: SERIES_EVENT });

    assert.equal(planned.ok, true);
  });
});

/** Protects which scopes a delete offers. */
describe('when Delete is pressed', () => {
  it('offers only the event itself for a one-time event', () => {
    assert.deepEqual(listDeleteScopes(ONE_TIME_EVENT), [EventScope.One]);
  });

  it('offers one day or this and later for a series', () => {
    assert.deepEqual(listDeleteScopes(SERIES_EVENT), [EventScope.One, EventScope.ThisAndLater]);
  });
});
