import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { resolveCreationHorizon } from './resolve-creation-horizon';

const NOW = new Date('2026-06-15T12:00:00.000Z');

describe('when choosing how far events are created', () => {
  const cases = new Map([
    [
      'stops at a range end inside two years',
      ['2028-06-15T11:59:59.999Z', '2028-06-15T11:59:59.999Z'],
    ],
    [
      'allows a range end exactly two years ahead',
      ['2028-06-15T12:00:00.000Z', '2028-06-15T12:00:00.000Z'],
    ],
    ['stops two years ahead of today', ['2028-06-15T12:00:00.001Z', '2028-06-15T12:00:00.000Z']],
  ]);

  for (const [behaviour, [rangeEnd = '', expected]] of cases) {
    it(behaviour, () => {
      const horizon = resolveCreationHorizon({ rangeEnd: new Date(rangeEnd), now: NOW });

      assert.equal(horizon.toISOString(), expected);
    });
  }
});
