import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { decodePageOf, isStringArray } from './decoders';
import type { Decoder } from './types';

// The simplest item decoder, so only the page handling is under test.
const decodeLabel: Decoder<string> = (value) => (typeof value === 'string' ? value : undefined);
const decodeLabelPage = decodePageOf(decodeLabel);

// Protects the two shapes a list endpoint answers with.
test('decodePageOf accepts a page with or without a further one', () => {
  assert.deepEqual(decodeLabelPage({ nextCursor: 'abc', records: ['x'] }), {
    nextCursor: 'abc',
    records: ['x'],
  });
  assert.deepEqual(decodeLabelPage({ nextCursor: null, records: [] }), {
    nextCursor: null,
    records: [],
  });
});

// Protects components from partial pages, including the old bare-array answer.
test('decodePageOf rejects anything else', () => {
  const invalidPages = [
    ['x'],
    null,
    { records: ['x'] },
    { nextCursor: 1, records: [] },
    { nextCursor: null, records: ['x', 2] },
  ];

  assert.ok(isStringArray(['x']));
  invalidPages.forEach((page) => assert.equal(decodeLabelPage(page), undefined));
});
