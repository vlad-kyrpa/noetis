import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { listFilterTags, toggleTagLabel } from './tag-filter';

/** Protects the tag filter's options and selection. */
describe('when filtering by tags', () => {
  it('adds an unselected tag', () => {
    assert.deepEqual(toggleTagLabel({ label: 'home', tags: ['work'] }), ['work', 'home']);
  });

  it('removes a selected tag', () => {
    assert.deepEqual(toggleTagLabel({ label: 'work', tags: ['work', 'home'] }), ['home']);
  });

  it('offers selected tags that the tag list does not have, so they can be removed', () => {
    const options = listFilterTags({ available: ['home', 'work'], selected: ['work', 'gone'] });

    assert.deepEqual(options, ['home', 'work', 'gone']);
  });
});
