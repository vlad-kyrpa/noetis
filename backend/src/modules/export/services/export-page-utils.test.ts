import { strict as assert } from 'node:assert';
import test from 'node:test';
import { EXPORT_PAGE_SIZE, resolveNextCursor } from './export-page-utils';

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
