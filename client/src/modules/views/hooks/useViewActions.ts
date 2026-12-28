import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { describeDeleteViewFailure } from '../api/delete-view-failure';
import { viewsClientModule } from '../api/views-client';
import { ViewDeletionPhase } from '../types';
import type { UseViewActionsParams, ViewActionsModel, ViewId } from '../types';
import { createIdleViewDeletion, resolveViewDeletion } from '../view-deletion';
import { findLoadedView } from '../view-lookup';

/**
 * The edit and delete actions of the open view, shared by every area. The confirmation belongs
 * to one view: opening another drops it.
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
  const [deletion, setDeletion] = useState(() => createIdleViewDeletion(viewId));
  const currentDeletion = resolveViewDeletion({ deletion, viewId });
  // What is on screen when a delete finishes; `null` once the panel is gone.
  const openViewIdRef = useRef<ViewId | null>(viewId);

  // Adjusting state while rendering, so another view never shows this one's confirmation.
  if (currentDeletion !== deletion) {
    setDeletion(currentDeletion);
  }

  useLayoutEffect(() => {
    openViewIdRef.current = viewId;

    return (): void => {
      openViewIdRef.current = null;
    };
  }, [viewId]);

  const openEditForm = useCallback((): void => {
    void navigate(editPath);
  }, [editPath, navigate]);

  const askToDelete = useCallback((): void => {
    setDeletion({ failureMessage: null, phase: ViewDeletionPhase.Confirming, viewId });
  }, [viewId]);

  const cancelDeletion = useCallback((): void => {
    setDeletion(createIdleViewDeletion(viewId));
  }, [viewId]);

  const deleteView = useCallback(async (): Promise<void> => {
    setDeletion({ failureMessage: null, phase: ViewDeletionPhase.Deleting, viewId });
    const removeResult = await viewsClient.remove([viewId]);

    if (removeResult.ok) {
      reloadViews();

      // The user may have moved on; only leave the view that no longer exists.
      if (openViewIdRef.current === viewId) {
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
  }, [areaRootPath, navigate, reloadViews, viewId, viewsClient]);

  const confirmDeletion = useCallback((): void => {
    void deleteView();
  }, [deleteView]);

  const loadedView = findLoadedView({ viewId, views });
  // Named even during a reload, so the question does not blink away.
  const viewTitle = views.views.find((view) => view.id === viewId)?.title;
  const isDeleting = currentDeletion.phase === ViewDeletionPhase.Deleting;
  const isConfirmationShown =
    currentDeletion.phase !== ViewDeletionPhase.Idle && viewTitle !== undefined;

  return {
    confirmation: isConfirmationShown
      ? {
          failureMessage: currentDeletion.failureMessage,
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
