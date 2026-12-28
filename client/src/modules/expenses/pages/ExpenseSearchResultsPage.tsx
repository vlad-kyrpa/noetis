import { Box, BoxSurface, Heading } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { LayoutScale } from '../../../common/components/Layout/types';
import { LoadMoreButton } from '../../../common/components/LoadMoreButton/LoadMoreButton';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';
import { useLayout } from '../../../common/hooks/useLayout';
import { GLOBAL_SEARCH_SCOPE, searchForScope } from '../../../common/search/scope';
import { routes } from '../../../routes';
import { ExpenseList } from '../components/ExpenseList/ExpenseList';
import { ExpenseTotals } from '../components/ExpenseTotals/ExpenseTotals';
import { useExpenseList } from '../hooks/useExpenseList';
import { useExpenseSummary } from '../hooks/useExpenseSummary';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import { toSearchExpenseListQuery } from '../search/to-expense-list-query';

const PANEL_HEADING_ID = 'expense-search-results-title';
const NO_SUBMISSION = 0;
const EMPTY_MESSAGE = 'Nothing found';
const NO_SEARCH_MESSAGE = 'Enter a search above, e.g. #food lunch';

/**
 * Results of a search run with no view open, across all time, with their spent and gained
 * totals. The active search is page state, so after a reload it waits for the next submit.
 */
export function ExpenseSearchResultsPage(): ReactElement {
  const { activeSearch, clearSearch } = useExpensesOutletContext();
  const isSplit = useLayout() !== LayoutScale.Mobile;
  const search = searchForScope({ active: activeSearch, scope: GLOBAL_SEARCH_SCOPE });
  const query = useMemo(
    () => (search === null ? null : toSearchExpenseListQuery(search)),
    [search],
  );
  const submission = search === null ? NO_SUBMISSION : (activeSearch?.submission ?? NO_SUBMISSION);
  const expenseList = useExpenseList({ query, submission });
  const summary = useExpenseSummary({ query, submission });

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={isSplit ? null : routes.expenses.root}
        onClearSearch={clearSearch}
        search={search}
        title={<Heading.H3 id={PANEL_HEADING_ID}>Search results</Heading.H3>}
      />
      {search === null ? (
        <PanelPlaceholder>{NO_SEARCH_MESSAGE}</PanelPlaceholder>
      ) : (
        <>
          <ExpenseTotals onRetry={summary.reload} state={summary.state} summary={summary.value} />
          <ExpenseList
            emptyMessage={EMPTY_MESSAGE}
            expenses={expenseList.records}
            onRetry={expenseList.reload}
            state={expenseList.state}
          />
          <LoadMoreButton
            hasMore={expenseList.hasMore}
            nextPageState={expenseList.nextPageState}
            onLoadMore={expenseList.loadMore}
          />
        </>
      )}
    </Box>
  );
}
