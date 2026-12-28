import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditViewPage } from '../../views/pages/EditViewPage';
import type { View } from '../../views/types';
import { useNotesOutletContext } from '../hooks/useNotesOutletContext';
import { isNoteBuiltInViewId } from '../views/built-in-views';
import { createNoteViewPath } from '../views/note-path';

// Only mounted under `views/:viewId/edit`, so a missing param means the route table is broken.
const MISSING_VIEW_ID = '';

/** Mounts the shared edit view page for notes: saving reloads the list and opens the view. */
export function EditNoteViewPage(): ReactElement {
  const { reloadViews, views } = useNotesOutletContext();
  const { viewId = MISSING_VIEW_ID } = useParams();
  const navigate = useNavigate();

  const openSavedView = useCallback(
    (view: View): void => {
      reloadViews();
      void navigate(createNoteViewPath(view.id));
    },
    [navigate, reloadViews],
  );

  const returnToView = useCallback((): void => {
    void navigate(createNoteViewPath(viewId));
  }, [navigate, viewId]);

  return (
    <EditViewPage
      isBuiltInView={isNoteBuiltInViewId(viewId)}
      onCancel={returnToView}
      onRetry={reloadViews}
      onSaved={openSavedView}
      viewId={viewId}
      views={views}
    />
  );
}
