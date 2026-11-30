import { Container, ContainerSize, Space, Stack } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { useOutlet } from 'react-router-dom';
import { AreaPageHeader } from '../../../common/components/AreaPageHeader/AreaPageHeader';
import { LayoutScale } from '../../../common/components/Layout/types';
import { NoViewSelected } from '../../../common/components/NoViewSelected/NoViewSelected';
import { SearchBar } from '../../../common/components/SearchBar/SearchBar';
import { SplitPanes } from '../../../common/components/SplitPanes/SplitPanes';
import { useLayout } from '../../../common/hooks/useLayout';
import { ViewsList } from '../../views/components/ViewsList/ViewsList';
import { useSavedViews } from '../../views/hooks/useSavedViews';
import { ViewType } from '../../views/types';
import { BalanceTotal } from '../components/BalanceTotal/BalanceTotal';
import { useExpenseSearch, useIsExpenseDetailsOpen } from '../hooks/useExpenseSearch';
import { useExpenseSummary } from '../hooks/useExpenseSummary';
import type { ExpenseListQuery, ExpensesOutletContext } from '../types';
import { createExpenseViewPath } from '../views/expense-path';
import { ORDERED_EXPENSE_BUILT_IN_VIEWS } from '../views/periods';

const PAGE_TITLE_ID = 'expenses-page-title';
const SEARCH_INPUT_ID = 'expenses-search';
const SEARCH_PLACEHOLDER = '#tag some text';
const VIEWS_LIST_LABEL = 'Expense views';
// No filters: the summary totals every record, which is the current balance.
const BALANCE_QUERY: ExpenseListQuery = {};
const BALANCE_SUBMISSION = 0;

/**
 * Shell of the expenses area: the heading with the current balance, the search bar, then the
 * views list and the open panel. Tablet and PC split the page; mobile, and any layout showing a
 * record, shows either the list or the panel.
 */
export function ExpensesPage(): ReactElement {
  const { reload, state, views } = useSavedViews(ViewType.Expense);
  const { active, clear, inputState } = useExpenseSearch();
  const balance = useExpenseSummary({ query: BALANCE_QUERY, submission: BALANCE_SUBMISSION });
  const isExpenseDetailsOpen = useIsExpenseDetailsOpen();
  const hasSplitPanes = useLayout() !== LayoutScale.Mobile && !isExpenseDetailsOpen;

  const outletContext = useMemo<ExpensesOutletContext>(
    () => ({
      activeSearch: active,
      clearSearch: clear,
      reloadBalance: balance.reload,
      reloadViews: reload,
      views: { state, views },
    }),
    [active, balance.reload, clear, reload, state, views],
  );
  const panel = useOutlet(outletContext);
  const viewsList = (
    <ViewsList
      builtInViews={ORDERED_EXPENSE_BUILT_IN_VIEWS}
      createViewPath={createExpenseViewPath}
      customViews={views}
      customViewsState={state}
      label={VIEWS_LIST_LABEL}
      onRetry={reload}
    />
  );
  const balanceTotal = <BalanceTotal balance={balance.value.balance} state={balance.state} />;

  return (
    <Container aria-labelledby={PAGE_TITLE_ID} as="section" px={Space.S0} size={ContainerSize.Lg}>
      <Stack>
        <AreaPageHeader aside={balanceTotal} headingId={PAGE_TITLE_ID} title="Expenses" />
        <SearchBar
          failureMessage={inputState.failureMessage}
          id={SEARCH_INPUT_ID}
          label="Search expenses"
          onChange={inputState.setInput}
          onSubmit={inputState.submit}
          placeholder={SEARCH_PLACEHOLDER}
          value={inputState.input}
        />
        {hasSplitPanes ? (
          <SplitPanes primary={viewsList} secondary={panel ?? <NoViewSelected />} />
        ) : (
          (panel ?? viewsList)
        )}
      </Stack>
    </Container>
  );
}
