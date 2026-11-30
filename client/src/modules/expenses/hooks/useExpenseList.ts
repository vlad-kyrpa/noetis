import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { QueryLoadState } from '../../../common/load-state/types';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { expensesClientModule } from '../api/expenses-client';
import type { ExpenseListQuery, ExpenseRecord } from '../types';

const NO_EXPENSES: readonly ExpenseRecord[] = [];

interface UseExpenseListParams {
  // `null` means nothing to fetch yet; callers memoize it.
  readonly query: ExpenseListQuery | null;
  readonly submission: number;
}

/** Loads the records one view or search shows, newest first. */
export function useExpenseList({
  query,
  submission,
}: UseExpenseListParams): QueryLoadState<readonly ExpenseRecord[]> {
  const expensesClient = useModuleClient(expensesClientModule);
  const loadExpenses = useCallback(
    (listQuery: ExpenseListQuery): BackendResult<readonly ExpenseRecord[]> =>
      expensesClient.list(listQuery),
    [expensesClient],
  );

  return useQueryLoad({ emptyValue: NO_EXPENSES, load: loadExpenses, query, submission });
}
