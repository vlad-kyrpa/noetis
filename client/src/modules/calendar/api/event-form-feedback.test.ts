import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { ApiFailureKind } from '../../../common/api/types';
import { toEventFormFeedback } from './event-form-feedback';

// The message shown for a request the server answered with this status.
const readMessage = (status: number): string | null =>
  toEventFormFeedback({ kind: ApiFailureKind.Http, message: 'Server says no.', status }).message;

/** Protects what the form says when a save or delete fails. */
describe('when an event change fails', () => {
  it('asks to reload after a conflicting change', () => {
    assert.equal(
      readMessage(409),
      'This event changed somewhere else. Reload the page and try again.',
    );
  });

  it('says a missing event is gone', () => {
    assert.equal(readMessage(404), 'This event no longer exists.');
  });

  it('shows why the server refused the fields', () => {
    assert.equal(readMessage(400), 'Server says no.');
  });

  it('offers another try for a server error', () => {
    assert.equal(readMessage(500), 'Could not save the change. Please try again.');
  });

  it('puts validation issues on their fields without a form message', () => {
    const issues = { title: 'Enter an event title.' };

    assert.deepEqual(toEventFormFeedback({ issues, kind: ApiFailureKind.Validation }), {
      issues,
      message: null,
    });
  });

  it('says the session ended', () => {
    const feedback = toEventFormFeedback({ kind: ApiFailureKind.Unauthorized, message: 'No.' });

    assert.equal(feedback.message, 'Your session ended. Log in again to save the event.');
  });

  it('says the answer could not be read', () => {
    const feedback = toEventFormFeedback({ kind: ApiFailureKind.Decode });

    assert.equal(feedback.message, 'The server sent an unexpected response.');
  });

  it('names a lost connection', () => {
    const feedback = toEventFormFeedback({ kind: ApiFailureKind.Network });

    assert.equal(feedback.message, 'Unable to reach the server. Check your connection.');
  });
});
