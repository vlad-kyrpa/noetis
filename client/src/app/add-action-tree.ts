import type { AddActionTrees, ContextAddAction } from '../common/components/ContextAddButton/types';
import { AppArea } from '../common/navigation/types';
import type { RouteTreeNode } from '../common/navigation/types';
import { routes } from '../routes';

const CREATE_VIEW_LABEL = 'Create view';

interface AreaRoutes {
  readonly create: string;
  readonly createView: string;
  readonly details: string;
  readonly editView: string;
  readonly list: string;
  readonly root: string;
  readonly search: string;
}

interface CreateAreaAddActionTreeParams {
  readonly areaRoutes: AreaRoutes;
  readonly createRecordLabel: string;
}

// The views list and the view forms create views, every other page of an area creates records.
// The first matching child wins, so static paths come before the dynamic ones that also match them.
const createAreaAddActionTree = ({
  areaRoutes,
  createRecordLabel,
}: CreateAreaAddActionTreeParams): RouteTreeNode<ContextAddAction | null> => {
  const createView: ContextAddAction = { label: CREATE_VIEW_LABEL, route: areaRoutes.createView };
  const createRecord: ContextAddAction = { label: createRecordLabel, route: areaRoutes.create };

  return {
    children: [
      { pattern: areaRoutes.createView, value: createView },
      { pattern: areaRoutes.editView, value: createView },
      { pattern: areaRoutes.list, value: createRecord },
      { pattern: areaRoutes.search, value: createRecord },
      { pattern: areaRoutes.create, value: createRecord },
      { pattern: areaRoutes.details, value: createRecord },
    ],
    pattern: areaRoutes.root,
    value: createView,
  };
};

export const ADD_ACTION_TREES: AddActionTrees = {
  [AppArea.Home]: { pattern: routes.home, value: { label: 'Quick add', route: null } },
  [AppArea.Tasks]: createAreaAddActionTree({
    areaRoutes: routes.tasks,
    createRecordLabel: 'Create task',
  }),
  [AppArea.Notes]: createAreaAddActionTree({
    areaRoutes: routes.notes,
    createRecordLabel: 'Create note',
  }),
  [AppArea.Expenses]: createAreaAddActionTree({
    areaRoutes: routes.expenses,
    createRecordLabel: 'Add record',
  }),
  [AppArea.Calendar]: {
    pattern: routes.calendar.root,
    value: { label: 'Create event', route: routes.calendar.create },
  },
  [AppArea.Menu]: { pattern: routes.menu, value: null },
};
