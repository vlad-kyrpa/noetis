import { Pencil, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { ContextMenuButton } from '../../../../common/components/ContextMenuButton/ContextMenuButton';
import type { ContextMenuAction } from '../../../../common/components/ContextMenuButton/types';
import type { ViewActionsProps } from '../../types';

/** The ⋯ menu shown at the top right of an open custom view. */
export function ViewActions({
  isDeleting,
  isViewAvailable,
  onDelete,
  onEdit,
}: ViewActionsProps): ReactElement {
  const isDisabled = !isViewAvailable || isDeleting;
  const actions: readonly ContextMenuAction[] = [
    { disabled: isDisabled, icon: Pencil, id: 'edit-view', label: 'Edit view', onSelect: onEdit },
    {
      disabled: isDisabled,
      icon: Trash2,
      id: 'delete-view',
      label: 'Delete view',
      onSelect: onDelete,
    },
  ];

  return <ContextMenuButton actions={actions} label="View actions" />;
}
