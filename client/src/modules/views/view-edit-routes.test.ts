import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { matchPath } from 'react-router-dom';
import { ADD_ACTION_TREES } from '../../app/add-action-tree';
import { AppArea } from '../../common/navigation/types';
import { resolveRouteValue } from '../../common/navigation/route-tree';
import { Weekday } from '../../common/regional/types';
import type { IsoDate } from '../../common/regional/types';
import { routes } from '../../routes';
import { createExpenseViewEditPath, matchExpenseViewId } from '../expenses/views/expense-path';
import { createNoteViewEditPath, matchNoteViewId } from '../notes/views/note-path';
import { resolveReturnSelection } from '../tasks/views/return-selection';
import { createTaskViewEditPath } from '../tasks/views/view-path';

const VIEW_ID = 'view-1';

/** Protects the edit URL of every area. */
test('edit paths live under the view', () => {
  assert.equal(createTaskViewEditPath(VIEW_ID), '/tasks/views/view-1/edit');
  assert.equal(createNoteViewEditPath(VIEW_ID), '/notes/views/view-1/edit');
  assert.equal(createExpenseViewEditPath(VIEW_ID), '/expenses/views/view-1/edit');
});

/** Protects the search scope and draft defaults: the edit form is not an open list. */
test('the edit path is not an open view', () => {
  assert.equal(matchNoteViewId(createNoteViewEditPath(VIEW_ID)), null);
  assert.equal(matchExpenseViewId(createExpenseViewEditPath(VIEW_ID)), null);
  assert.equal(matchPath(routes.tasks.list, createTaskViewEditPath(VIEW_ID)), null);
  assert.equal(
    resolveReturnSelection({
      firstDayOfWeek: Weekday.Monday,
      returnTo: createTaskViewEditPath(VIEW_ID),
      today: '2026-01-01' as IsoDate,
    }),
    null,
  );
});

/** Protects the full-width details layout from claiming the edit page. */
test('the edit path is not a record details page', () => {
  assert.equal(matchPath(routes.tasks.details, createTaskViewEditPath(VIEW_ID)), null);
  assert.equal(matchPath(routes.notes.details, createNoteViewEditPath(VIEW_ID)), null);
  assert.equal(matchPath(routes.expenses.details, createExpenseViewEditPath(VIEW_ID)), null);
});

/** Protects the + button: on a view form it creates views, like on the create form. */
test('+ creates a view on the edit page', () => {
  const editPages = [
    { area: AppArea.Tasks, pathname: createTaskViewEditPath(VIEW_ID), route: routes.tasks },
    { area: AppArea.Notes, pathname: createNoteViewEditPath(VIEW_ID), route: routes.notes },
    {
      area: AppArea.Expenses,
      pathname: createExpenseViewEditPath(VIEW_ID),
      route: routes.expenses,
    },
  ] as const;

  editPages.forEach(({ area, pathname, route }) => {
    const addAction = resolveRouteValue({ node: ADD_ACTION_TREES[area], pathname });

    assert.equal(addAction?.route, route.createView);
  });
});
