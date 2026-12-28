import type { AddActionTrees, ContextAddAction } from '../common/components/ContextAddButton/types';
import { AppArea } from '../common/navigation/types';
import { routes } from '../routes';

const CREATE_VIEW: ContextAddAction = { label: 'Create view', route: routes.tasks.createView };
const CREATE_TASK: ContextAddAction = { label: 'Create task', route: routes.tasks.create };
const CREATE_NOTE_VIEW: ContextAddAction = { label: 'Create view', route: routes.notes.createView };
const CREATE_NOTE: ContextAddAction = { label: 'Create note', route: routes.notes.create };
const CREATE_EXPENSE_VIEW: ContextAddAction = {
  label: 'Create view',
  route: routes.expenses.createView,
};
const CREATE_EXPENSE: ContextAddAction = { label: 'Add record', route: routes.expenses.create };

// What + does at each URL. Every area owns one subtree rooted at its route root; the deepest
// matching node with a value wins. `null` hides the button, `route: null` only logs (no flow yet).
// In tasks: the views list and the view forms create views, any open list creates tasks.
export const ADD_ACTION_TREES: AddActionTrees = {
  [AppArea.Home]: { pattern: routes.home, value: { label: 'Quick add', route: null } },
  [AppArea.Tasks]: {
    children: [
      // Static `views/new` before `views/:viewId`, which would also match it.
      { pattern: routes.tasks.createView, value: CREATE_VIEW },
      // The edit form is a view form too; before `views/:viewId`, which would also match it.
      { pattern: routes.tasks.editView, value: CREATE_VIEW },
      { pattern: routes.tasks.list, value: CREATE_TASK },
      { pattern: routes.tasks.search, value: CREATE_TASK },
      { pattern: routes.tasks.create, value: CREATE_TASK },
      // Last: `:taskId` would also match `search` and `new`.
      { pattern: routes.tasks.details, value: CREATE_TASK },
    ],
    pattern: routes.tasks.root,
    value: CREATE_VIEW,
  },
  // Notes mirror tasks: the views list and the view forms create views, the rest notes.
  [AppArea.Notes]: {
    children: [
      // Static `views/new` before `views/:viewId`, which would also match it.
      { pattern: routes.notes.createView, value: CREATE_NOTE_VIEW },
      // The edit form is a view form too; before `views/:viewId`, which would also match it.
      { pattern: routes.notes.editView, value: CREATE_NOTE_VIEW },
      { pattern: routes.notes.list, value: CREATE_NOTE },
      { pattern: routes.notes.search, value: CREATE_NOTE },
      { pattern: routes.notes.create, value: CREATE_NOTE },
      // Last: `:noteId` would also match `search` and `new`.
      { pattern: routes.notes.details, value: CREATE_NOTE },
    ],
    pattern: routes.notes.root,
    value: CREATE_NOTE_VIEW,
  },
  // Expenses mirror tasks: the views list and the view forms create views, the rest records.
  [AppArea.Expenses]: {
    children: [
      // Static `views/new` before `views/:viewId`, which would also match it.
      { pattern: routes.expenses.createView, value: CREATE_EXPENSE_VIEW },
      // The edit form is a view form too; before `views/:viewId`, which would also match it.
      { pattern: routes.expenses.editView, value: CREATE_EXPENSE_VIEW },
      { pattern: routes.expenses.list, value: CREATE_EXPENSE },
      { pattern: routes.expenses.search, value: CREATE_EXPENSE },
      { pattern: routes.expenses.create, value: CREATE_EXPENSE },
      // Last: `:expenseId` would also match `search` and `new`.
      { pattern: routes.expenses.details, value: CREATE_EXPENSE },
    ],
    pattern: routes.expenses.root,
    value: CREATE_EXPENSE_VIEW,
  },
  [AppArea.Menu]: { pattern: routes.menu, value: null },
};
