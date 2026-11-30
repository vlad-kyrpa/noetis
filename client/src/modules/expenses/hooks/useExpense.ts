import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { useRecordLoad } from '../../../common/load-state/useRecordLoad';
import { expensesClientModule } from '../api/expenses-client';
import type { ExpenseDetailsState, ExpenseId, ExpenseRecord } from '../types';

/**
 * Loads one record for the details page, with "not found" told apart from retryable failures.
 * Side effects: requests the record whenever the id changes or `reload` is called.
 */
export function useExpense(expenseId: ExpenseId): ExpenseDetailsState {
  const expensesClient = useModuleClient(expensesClientModule);
  const loadExpense = useCallback(
    (id: ExpenseId): BackendResult<ExpenseRecord> => expensesClient.get(id),
    [expensesClient],
  );
  const { record, replaceRecord, ...expenseLoad } = useRecordLoad({
    id: expenseId,
    load: loadExpense,
  });

  return { ...expenseLoad, expense: record, replaceExpense: replaceRecord };
}
