import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditViewPage } from '../../views/pages/EditViewPage';
import type { View } from '../../views/types';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import { isExpenseBuiltInViewId } from '../views/periods';
import { createExpenseViewPath } from '../views/expense-path';

// Only mounted under `views/:viewId/edit`, so a missing param means the route table is broken.
const MISSING_VIEW_ID = '';

/** Mounts the shared edit view page for expenses: saving reloads the list and opens the view. */
export function EditExpenseViewPage(): ReactElement {
  const { reloadViews, views } = useExpensesOutletContext();
  const { viewId = MISSING_VIEW_ID } = useParams();
  const navigate = useNavigate();

  const openSavedView = useCallback(
    (view: View): void => {
      reloadViews();
      void navigate(createExpenseViewPath(view.id));
    },
    [navigate, reloadViews],
  );

  const returnToView = useCallback((): void => {
    void navigate(createExpenseViewPath(viewId));
  }, [navigate, viewId]);

  return (
    <EditViewPage
      isBuiltInView={isExpenseBuiltInViewId(viewId)}
      onCancel={returnToView}
      onRetry={reloadViews}
      onSaved={openSavedView}
      viewId={viewId}
      views={views}
    />
  );
}
