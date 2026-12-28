import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { LoadState } from '../../common/load-state/types';
import { ViewDeletionPhase, ViewEditStateKind, ViewType } from './types';
import type { SavedViewsSnapshot, View } from './types';
import { resolveViewDeletion } from './view-deletion';
import { toViewFormValues } from './view-form-values';
import { findLoadedView, resolveViewEditState } from './view-lookup';

const VIEW: View = { id: 'view-1', tags: ['work', 'urgent'], title: 'Work', type: ViewType.Task };

interface CreateSnapshotParams {
  readonly state: LoadState;
  readonly views?: readonly View[];
}

// The views list as the outlet context would hand it over.
const createSnapshot = ({ state, views = [] }: CreateSnapshotParams): SavedViewsSnapshot => ({
  state,
  views,
});

// The edit page state of a custom (not built-in) view id.
const resolveCustomState = (views: SavedViewsSnapshot): ViewEditStateKind =>
  resolveViewEditState({ isBuiltInView: false, viewId: VIEW.id, views }).kind;

/** Protects deep links and refreshes, where the list arrives after the page. */
test('the edit page waits for the list, reports its failure, or misses the view', () => {
  assert.equal(
    resolveCustomState(createSnapshot({ state: LoadState.Loading })),
    ViewEditStateKind.Loading,
  );
  assert.equal(
    resolveCustomState(createSnapshot({ state: LoadState.Failed })),
    ViewEditStateKind.Failed,
  );
  assert.equal(
    resolveCustomState(createSnapshot({ state: LoadState.Ready })),
    ViewEditStateKind.Missing,
  );
});

/** Protects typed input: a reload keeps the previous list, so the form stays mounted. */
test('the edit page is ready whenever the view is in the snapshot', () => {
  [LoadState.Ready, LoadState.Loading].forEach((state) => {
    assert.deepEqual(
      resolveViewEditState({
        isBuiltInView: false,
        viewId: VIEW.id,
        views: createSnapshot({ state, views: [VIEW] }),
      }),
      { kind: ViewEditStateKind.Ready, view: VIEW },
    );
  });
});

/** Protects built-in views, which can never be edited, even while the list loads. */
test('built-in view ids are missing', () => {
  const editState = resolveViewEditState({
    isBuiltInView: true,
    viewId: 'all',
    views: createSnapshot({ state: LoadState.Loading }),
  });

  assert.equal(editState.kind, ViewEditStateKind.Missing);
});

/** Protects the menu actions from running on a view that is not (yet) there. */
test('findLoadedView only finds views of a ready list', () => {
  // Looks for the same view in every snapshot.
  const findIn = (views: SavedViewsSnapshot): View | undefined =>
    findLoadedView({ viewId: VIEW.id, views });

  assert.equal(findIn(createSnapshot({ state: LoadState.Ready, views: [VIEW] })), VIEW);
  assert.equal(findIn(createSnapshot({ state: LoadState.Loading, views: [VIEW] })), undefined);
  assert.equal(findIn(createSnapshot({ state: LoadState.Ready })), undefined);
});

/** Protects the prefill of the edit form. */
test('toViewFormValues turns a view into editable text', () => {
  assert.deepEqual(toViewFormValues(VIEW), {
    tagsText: 'work, urgent',
    title: 'Work',
    type: ViewType.Task,
  });
});

/** Protects against a confirmation following the user to another view. */
test('resolveViewDeletion resets when another view is open', () => {
  const deletion = {
    failureMessage: 'Failed.',
    phase: ViewDeletionPhase.Confirming,
    viewId: VIEW.id,
  };

  assert.equal(resolveViewDeletion({ deletion, viewId: VIEW.id }), deletion);
  assert.deepEqual(resolveViewDeletion({ deletion, viewId: 'view-2' }), {
    failureMessage: null,
    phase: ViewDeletionPhase.Idle,
    viewId: 'view-2',
  });
});
