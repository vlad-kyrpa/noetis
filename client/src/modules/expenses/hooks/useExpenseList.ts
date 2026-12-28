import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { PagedLoadState } from '../../../common/load-state/types';
import { usePagedLoad } from '../../../common/load-state/usePagedLoad';
import { expensesClientModule } from '../api/expenses-client';
import type { ExpenseListQuery, ExpenseRecord } from '../types';

interface UseExpenseListParams {
  // `null` means nothing to fetch yet; callers memoize it.
  readonly query: ExpenseListQuery | null;
  readonly submission: number;
}

/** Loads the records one view or search shows, newest first and page by page. */
export function useExpenseList({
  query,
  submission,
}: UseExpenseListParams): PagedLoadState<ExpenseRecord> {
  const expensesClient = useModuleClient(expensesClientModule);

  return usePagedLoad({ load: expensesClient.list, query, submission });
}
