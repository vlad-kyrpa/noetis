import { strict as assert } from 'node:assert';
import test from 'node:test';
import { groupValuesByOwner, readOwnedValues } from './owned-values';

/** Verifies batched link rows are split back into per-record relations. */
test('groupValuesByOwner keeps each owner values in link order', () => {
  const valuesByOwner = groupValuesByOwner([
    { ownerId: 'note-1', value: 'work' },
    { ownerId: 'note-2', value: 'home' },
    { ownerId: 'note-1', value: 'urgent' },
  ]);
  assert.deepEqual(readOwnedValues({ valuesByOwner, ownerId: 'note-1' }), ['work', 'urgent']);
  assert.deepEqual(readOwnedValues({ valuesByOwner, ownerId: 'note-2' }), ['home']);
});

/** Verifies a record without link rows has an empty relation list. */
test('readOwnedValues returns no values for an owner without links', () => {
  assert.deepEqual(readOwnedValues({ valuesByOwner: groupValuesByOwner([]), ownerId: 'x' }), []);
});
