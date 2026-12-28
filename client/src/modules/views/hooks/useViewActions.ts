import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { describeDeleteViewFailure } from '../api/delete-view-failure';
import { viewsClientModule } from '../api/views-client';
import { ViewDeletionPhase } from '../types';
import type { UseViewActionsParams, ViewActionsModel } from '../types';
import { createIdleViewDeletion } from '../view-deletion';
import { findListedView, findLoadedView } from '../view-lookup';
import { useOpenViewIdRef } from './useOpenViewIdRef';
import { useViewDeletion } from './useViewDeletion';

/**
 * The edit and delete actions of the open view, shared by every area. The confirmation belongs
 * to one view: opening another drops it, and a finished delete only leaves the view it removed.
 * Side effects: deletes through the backend, reloads the views list, and navigates.
 */
export function useViewActions({
  areaRootPath,
  editPath,
  reloadViews,
  viewId,
  views,
}: UseViewActionsParams): ViewActionsModel {
  const viewsClient = useModuleClient(viewsClientModule);
  const navigate = useNavigate();
  const { deletion, setDeletion } = useViewDeletion(viewId);
  const openViewIdRef = useOpenViewIdRef(viewId);

  const openEditForm = useCallback((): void => {
    void navigate(editPath);
  }, [editPath, navigate]);

  const askToDelete = useCallback((): void => {
    setDeletion({ failureMessage: null, phase: ViewDeletionPhase.Confirming, viewId });
  }, [setDeletion, viewId]);

  const cancelDeletion = useCallback((): void => {
    setDeletion(createIdleViewDeletion(viewId));
  }, [setDeletion, viewId]);

  const deleteView = useCallback(async (): Promise<void> => {
    setDeletion({ failureMessage: null, phase: ViewDeletionPhase.Deleting, viewId });
    const removeResult = await viewsClient.remove([viewId]);

    if (removeResult.ok) {
      reloadViews();

      const isDeletedViewStillOpen = openViewIdRef.current === viewId;

      if (isDeletedViewStillOpen) {
        void navigate(areaRootPath, { replace: true });
      }

      return;
    }

    const failureMessage = describeDeleteViewFailure(removeResult.error);

    setDeletion((latestDeletion) =>
      latestDeletion.viewId === viewId && latestDeletion.phase === ViewDeletionPhase.Deleting
        ? { failureMessage, phase: ViewDeletionPhase.Confirming, viewId }
        : latestDeletion,
    );
  }, [areaRootPath, navigate, openViewIdRef, reloadViews, setDeletion, viewId, viewsClient]);

  const confirmDeletion = useCallback((): void => {
    void deleteView();
  }, [deleteView]);

  const loadedView = findLoadedView({ viewId, views });
  const viewTitle = findListedView({ viewId, views })?.title;
  const isDeleting = deletion.phase === ViewDeletionPhase.Deleting;
  const isConfirmationShown = deletion.phase !== ViewDeletionPhase.Idle && viewTitle !== undefined;

  return {
    confirmation: isConfirmationShown
      ? {
          failureMessage: deletion.failureMessage,
          isDeleting,
          onCancel: cancelDeletion,
          onConfirm: confirmDeletion,
          viewTitle,
        }
      : null,
    menu: {
      isDeleting,
      isViewAvailable: loadedView !== undefined,
      onDelete: askToDelete,
      onEdit: openEditForm,
    },
  };
}
