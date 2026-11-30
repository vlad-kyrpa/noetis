import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../../../routes';
import { CreateViewPage } from '../../views/pages/CreateViewPage';
import { ViewType } from '../../views/types';
import type { View } from '../../views/types';
import { useNotesOutletContext } from '../hooks/useNotesOutletContext';
import { createNoteViewPath } from '../views/note-path';

// The notes area only creates note views, so the shared form shows no type picker.
const NOTE_VIEW_TYPES: readonly ViewType[] = [ViewType.Note];

/** Mounts the shared create view page for notes: a new view reloads the list and opens it. */
export function CreateNoteViewPage(): ReactElement {
  const { reloadViews } = useNotesOutletContext();
  const navigate = useNavigate();

  const openCreatedView = useCallback(
    (view: View): void => {
      reloadViews();
      void navigate(createNoteViewPath(view.id));
    },
    [navigate, reloadViews],
  );

  const returnToViews = useCallback((): void => {
    void navigate(routes.notes.root);
  }, [navigate]);

  return (
    <CreateViewPage onCancel={returnToViews} onCreated={openCreatedView} types={NOTE_VIEW_TYPES} />
  );
}
