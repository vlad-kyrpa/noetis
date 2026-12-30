import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { createCalendarEvent } from '../views/event-fixtures';
import { EventFrequency } from '../types';
import {
  decodeEvent,
  decodeEventList,
  decodeRemovedEvent,
  decodeSavedEvent,
  decodeTagLabels,
} from './decoders';

const EVENT = createCalendarEvent({ tags: ['work'] });

/** Protects the pages from partial or unexpected data. */
describe('when decoding event responses', () => {
  for (const frequency of Object.values(EventFrequency)) {
    it(`accepts a ${frequency} series with and without an end`, () => {
      const endless = createCalendarEvent({ repeat: { frequency, until: null } });
      const ending = createCalendarEvent({
        repeat: { frequency, until: '2027-01-01T00:00:00.000Z' },
      });

      assert.deepEqual(decodeEventList([endless, ending]), [endless, ending]);
    });
  }

  it('accepts a one-time event with a description', () => {
    const event = { ...EVENT, description: 'Notes' };

    assert.deepEqual(decodeEvent(event), event);
  });

  const broken = new Map<string, unknown>([
    ['nothing', null],
    ['a numeric title', { ...EVENT, title: 1 }],
    ['a missing id', { ...EVENT, id: undefined }],
    ['an unreadable start', { ...EVENT, startsAt: 'soon' }],
    ['an unreadable end', { ...EVENT, endsAt: '' }],
    ['a missing description', { ...EVENT, description: undefined }],
    ['non-text tags', { ...EVENT, tags: [1] }],
    ['a missing repeat', { ...EVENT, repeat: undefined }],
    ['an unknown frequency', { ...EVENT, repeat: { frequency: 'hourly', until: null } }],
    ['an unreadable series end', { ...EVENT, repeat: { frequency: 'daily', until: 'never' } }],
  ]);

  for (const [name, value] of broken) {
    it(`rejects ${name}`, () => {
      assert.equal(decodeEvent(value), undefined);
    });
  }

  it('rejects a whole list with one bad event', () => {
    assert.equal(decodeEventList([EVENT, {}]), undefined);
  });

  it('reads where a save put the event and which one was removed', () => {
    assert.deepEqual(decodeSavedEvent({ startsAt: EVENT.startsAt }), { startsAt: EVENT.startsAt });
    assert.deepEqual(decodeRemovedEvent({ id: 'event-1' }), { id: 'event-1' });
    assert.equal(decodeSavedEvent({ startsAt: 'soon' }), undefined);
    assert.equal(decodeRemovedEvent({}), undefined);
  });

  it('keeps only the labels of the tag list', () => {
    assert.deepEqual(decodeTagLabels([{ id: 't', label: 'work' }]), ['work']);
    assert.equal(decodeTagLabels([{ id: 't' }]), undefined);
    assert.equal(decodeTagLabels({}), undefined);
  });
});
