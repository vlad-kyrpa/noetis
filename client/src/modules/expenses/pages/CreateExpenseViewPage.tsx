import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../../../routes';
import { CreateViewPage } from '../../views/pages/CreateViewPage';
import { ViewType } from '../../views/types';
import type { View } from '../../views/types';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import { createExpenseViewPath } from '../views/expense-path';

// The expenses area only creates expense views, so the shared form shows no type picker.
const EXPENSE_VIEW_TYPES: readonly ViewType[] = [ViewType.Expense];

/** Mounts the shared create view page for expenses: a new view reloads the list and opens it. */
export function CreateExpenseViewPage(): ReactElement {
  const { reloadViews } = useExpensesOutletContext();
  const navigate = useNavigate();

  const openCreatedView = useCallback(
    (view: View): void => {
      reloadViews();
      void navigate(createExpenseViewPath(view.id));
    },
    [navigate, reloadViews],
  );

  const returnToViews = useCallback((): void => {
    void navigate(routes.expenses.root);
  }, [navigate]);

  return (
    <CreateViewPage
      onCancel={returnToViews}
      onCreated={openCreatedView}
      types={EXPENSE_VIEW_TYPES}
    />
  );
}
