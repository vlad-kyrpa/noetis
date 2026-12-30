import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { ApiFailureKind } from '../../common/api/types';
import type { ApiFailure } from '../../common/api/types';
import { canSaveTimeZone, toTimeZoneFailureMessage } from './time-zone-form-state';
import { TimeZoneFormState } from './types';

const UNCHANGED = {
  currentTimeZone: 'UTC',
  hasLoadFailed: false,
  selectedTimeZone: 'UTC',
  state: TimeZoneFormState.Ready,
};

describe('when the time zone form decides whether saving is offered', () => {
  const cases = new Map([
    ['offers nothing for the saved zone', { form: UNCHANGED, canSave: false }],
    [
      'offers saving another zone',
      { form: { ...UNCHANGED, selectedTimeZone: 'Asia/Tokyo' }, canSave: true },
    ],
    [
      'offers saving the shown zone when the saved one could not be loaded',
      { form: { ...UNCHANGED, hasLoadFailed: true }, canSave: true },
    ],
    [
      'blocks a second save while one runs',
      {
        form: { ...UNCHANGED, selectedTimeZone: 'Asia/Tokyo', state: TimeZoneFormState.Saving },
        canSave: false,
      },
    ],
  ]);

  for (const [behaviour, { form, canSave }] of cases) {
    it(behaviour, () => {
      assert.equal(canSaveTimeZone(form), canSave);
    });
  }
});

describe('when saving the time zone fails', () => {
  const cases: Record<ApiFailureKind, { failure: ApiFailure; message: string }> = {
    [ApiFailureKind.Validation]: {
      failure: { issues: { timeZone: 'Pick another zone.' }, kind: ApiFailureKind.Validation },
      message: 'Choose a known time zone.',
    },
    [ApiFailureKind.Unauthorized]: {
      failure: { kind: ApiFailureKind.Unauthorized, message: 'Unauthorized' },
      message: 'Your session ended. Log in again to save the time zone.',
    },
    [ApiFailureKind.Http]: {
      failure: { kind: ApiFailureKind.Http, message: 'Invalid request', status: 400 },
      message: 'Invalid request',
    },
    [ApiFailureKind.Network]: {
      failure: { kind: ApiFailureKind.Network },
      message: 'Unable to reach the server. Check your connection.',
    },
    [ApiFailureKind.Decode]: {
      failure: { kind: ApiFailureKind.Decode },
      message: 'The server sent an unexpected response.',
    },
  };

  for (const { failure, message } of Object.values(cases)) {
    it(`explains failure kind ${ApiFailureKind[failure.kind]}`, () => {
      assert.equal(toTimeZoneFailureMessage(failure), message);
    });
  }
});
