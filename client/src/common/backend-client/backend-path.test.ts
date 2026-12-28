import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { joinPath } from './backend-path';

/** Protects module endpoints from doubled or missing slashes. */
test('joinPath puts exactly one slash between the base and the path', () => {
  assert.equal(joinPath({ baseUrl: '/api/', path: '/tasks' }), '/api/tasks');
  assert.equal(joinPath({ baseUrl: '/api', path: 'tasks' }), '/api/tasks');
});

/** Protects root endpoints, which the backend does not serve with a trailing slash. */
test('joinPath returns the base itself for an empty path', () => {
  assert.equal(joinPath({ baseUrl: '/api/tasks', path: '' }), '/api/tasks');
});
