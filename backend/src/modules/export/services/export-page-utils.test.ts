import { strict as assert } from 'node:assert';
import test from 'node:test';
import {
  EXPORT_PAGE_SIZE,
  groupValuesByOwner,
  readOwnedValues,
  resolveNextCursor,
} from './export-page-utils';

/** Builds rows with ordered identifiers, standing in for one selected page. */
const createRows = (count: number): readonly { readonly id: string }[] =>
  Array.from({ length: count }, (_, index) => ({ id: `id-${String(index).padStart(3, '0')}` }));

/** Verifies a full page continues from its last identifier. */
test('resolveNextCursor continues after the last row of a full page', () => {
  const fullPage = createRows(EXPORT_PAGE_SIZE);
  assert.equal(resolveNextCursor(fullPage), fullPage.at(-1)?.id);
});

/** Verifies a short page ends the collection instead of requesting an empty page. */
test('resolveNextCursor ends the collection after a short page', () => {
  assert.equal(resolveNextCursor(createRows(EXPORT_PAGE_SIZE - 1)), null);
  assert.equal(resolveNextCursor([]), null);
});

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

/** Verifies a record without link rows exports an empty relation list. */
test('readOwnedValues returns no values for an owner without links', () => {
  assert.deepEqual(readOwnedValues({ valuesByOwner: groupValuesByOwner([]), ownerId: 'x' }), []);
});
