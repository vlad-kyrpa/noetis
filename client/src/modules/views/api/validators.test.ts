import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateRemoveViews } from './validators';

/** Protects the backend from an empty delete. */
test('validateRemoveViews needs at least one id', () => {
  assert.deepEqual(validateRemoveViews({ ids: ['view-1'] }), {});
  assert.ok(validateRemoveViews({ ids: [] }).ids);
});
