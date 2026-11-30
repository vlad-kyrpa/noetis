import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { QueryLoadState } from '../../../common/load-state/types';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { expensesClientModule } from '../api/expenses-client';
import type { ExpenseListQuery, ExpenseSummary } from '../types';

export const EMPTY_EXPENSE_SUMMARY: ExpenseSummary = { balance: 0, count: 0, gained: 0, spent: 0 };

interface UseExpenseSummaryParams {
  // The same query the list uses; an empty query totals every record (the balance).
  readonly query: ExpenseListQuery | null;
  readonly submission: number;
}

/** Loads the totals the backend computes for one filter set. */
export function useExpenseSummary({
  query,
  submission,
}: UseExpenseSummaryParams): QueryLoadState<ExpenseSummary> {
  const expensesClient = useModuleClient(expensesClientModule);
  const loadSummary = useCallback(
    (summaryQuery: ExpenseListQuery): BackendResult<ExpenseSummary> =>
      expensesClient.summarize(summaryQuery),
    [expensesClient],
  );

  return useQueryLoad({ emptyValue: EMPTY_EXPENSE_SUMMARY, load: loadSummary, query, submission });
}
