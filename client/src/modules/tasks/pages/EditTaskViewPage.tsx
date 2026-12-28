import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditViewPage } from '../../views/pages/EditViewPage';
import type { View } from '../../views/types';
import { useTasksOutletContext } from '../hooks/useTasksOutletContext';
import { isBuiltInViewId } from '../views/built-in-views';
import { createTaskViewPath } from '../views/view-path';

// Only mounted under `views/:viewId/edit`, so a missing param means the route table is broken.
const MISSING_VIEW_ID = '';

/** Mounts the shared edit view page for tasks: saving reloads the list and opens the view. */
export function EditTaskViewPage(): ReactElement {
  const { reloadViews, views } = useTasksOutletContext();
  const { viewId = MISSING_VIEW_ID } = useParams();
  const navigate = useNavigate();

  const openSavedView = useCallback(
    (view: View): void => {
      reloadViews();
      void navigate(createTaskViewPath(view.id));
    },
    [navigate, reloadViews],
  );

  const returnToView = useCallback((): void => {
    void navigate(createTaskViewPath(viewId));
  }, [navigate, viewId]);

  return (
    <EditViewPage
      isBuiltInView={isBuiltInViewId(viewId)}
      onCancel={returnToView}
      onRetry={reloadViews}
      onSaved={openSavedView}
      viewId={viewId}
      views={views}
    />
  );
}
