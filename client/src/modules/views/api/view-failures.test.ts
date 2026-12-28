import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ApiFailureKind } from '../../../common/api/types';
import { DeleteViewFailureKind, SaveViewFailureKind } from '../types';
import { describeDeleteViewFailure, toDeleteViewFailure } from './delete-view-failure';
import { toSaveViewFailure } from './save-view-failure';
import { toViewFormFeedback } from './view-form-feedback';

/** Protects the edit form's placement of each failure. */
test('save failures land on the title or on the form', () => {
  const duplicate = toViewFormFeedback({ kind: SaveViewFailureKind.DuplicateTitle });
  const missing = toViewFormFeedback({ kind: SaveViewFailureKind.Missing });

  assert.equal(duplicate.issues.title, 'A view with this title already exists.');
  assert.equal(duplicate.message, null);
  assert.deepEqual(missing, { issues: {}, message: 'This view no longer exists.' });
});

/** Protects field issues from being turned into a generic message. */
test('validation failures keep their field issues', () => {
  const issues = { title: 'Enter a view title.' };
  const failure = toSaveViewFailure({ issues, kind: ApiFailureKind.Validation });

  assert.deepEqual(toViewFormFeedback(failure), { issues, message: null });
});

/** Protects the retry prompt: every delete failure says something. */
test('delete failures are typed and described', () => {
  const offline = toDeleteViewFailure({ kind: ApiFailureKind.Network });
  const rejected = toDeleteViewFailure({
    kind: ApiFailureKind.Http,
    message: 'Server is busy.',
    status: 500,
  });

  assert.equal(offline.kind, DeleteViewFailureKind.Network);
  assert.match(describeDeleteViewFailure(offline), /reach the server/);
  assert.equal(describeDeleteViewFailure(rejected), 'Server is busy.');
});
