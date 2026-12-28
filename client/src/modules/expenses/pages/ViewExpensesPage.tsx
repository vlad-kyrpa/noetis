import { Box, BoxSurface, Heading } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { LayoutScale } from '../../../common/components/Layout/types';
import { LoadMoreButton } from '../../../common/components/LoadMoreButton/LoadMoreButton';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PeriodStepper } from '../../../common/components/PeriodStepper/PeriodStepper';
import { useLayout } from '../../../common/hooks/useLayout';
import { LoadState } from '../../../common/load-state/types';
import type { PeriodDirection } from '../../../common/regional/types';
import { useRegional } from '../../../common/regional/useRegional';
import { searchForScope } from '../../../common/search/scope';
import { routes } from '../../../routes';
import { DeleteViewConfirmation } from '../../views/components/DeleteViewConfirmation/DeleteViewConfirmation';
import { ViewActions } from '../../views/components/ViewActions/ViewActions';
import { useViewActions } from '../../views/hooks/useViewActions';
import type { SavedViewsSnapshot } from '../../views/types';
import { ExpenseList } from '../components/ExpenseList/ExpenseList';
import { ExpenseTotals } from '../components/ExpenseTotals/ExpenseTotals';
import { useExpenseList } from '../hooks/useExpenseList';
import { useExpenseSummary } from '../hooks/useExpenseSummary';
import { useExpenseViewSelection } from '../hooks/useExpenseViewSelection';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import { mergeExpenseListQueries, toSearchExpenseListQuery } from '../search/to-expense-list-query';
import { ExpenseSelectionKind } from '../types';
import type { ExpenseViewSelection } from '../types';
import {
  ALL_EXPENSES_LABEL,
  EXPENSE_PERIOD_DEFINITIONS,
  formatExpensePeriodTitle,
  toSelectionExpenseListQuery,
} from '../views/periods';
import { createExpenseViewEditPath } from '../views/expense-path';

const PANEL_HEADING_ID = 'expense-panel-title';
const NO_SUBMISSION = 0;
const EMPTY_VIEW_MESSAGE = 'No records — use + to add one';
const EMPTY_SEARCH_MESSAGE = 'Nothing found';
const LOADING_TITLE = 'Loading view…';
const MISSING_VIEW_TITLE = 'View not found';

interface ResolveSavedViewTitleParams {
  readonly viewId: string;
  readonly views: SavedViewsSnapshot;
}

interface ExpensePanelTitleProps {
  readonly locale: string;
  readonly onStep: (direction: PeriodDirection) => void;
  readonly selection: ExpenseViewSelection;
  readonly views: SavedViewsSnapshot;
}

// Names a saved view once the views list is in.
const resolveSavedViewTitle = ({ viewId, views }: ResolveSavedViewTitleParams): string => {
  const savedView = views.views.find((view) => view.id === viewId);

  if (savedView !== undefined) {
    return savedView.title;
  }

  return views.state === LoadState.Loading ? LOADING_TITLE : MISSING_VIEW_TITLE;
};

// A period gets "◀ November 2026 ▶"; All and saved views get a plain title.
function ExpensePanelTitle({
  locale,
  onStep,
  selection,
  views,
}: ExpensePanelTitleProps): ReactElement {
  if (selection.kind === ExpenseSelectionKind.Custom) {
    return (
      <Heading.H3 id={PANEL_HEADING_ID}>
        {resolveSavedViewTitle({ viewId: selection.viewId, views })}
      </Heading.H3>
    );
  }

  if (selection.kind === ExpenseSelectionKind.All) {
    return <Heading.H3 id={PANEL_HEADING_ID}>{ALL_EXPENSES_LABEL}</Heading.H3>;
  }

  const { nextLabel, previousLabel } = EXPENSE_PERIOD_DEFINITIONS[selection.period.kind];

  return (
    <PeriodStepper
      headingId={PANEL_HEADING_ID}
      nextLabel={nextLabel}
      onStep={onStep}
      previousLabel={previousLabel}
      title={formatExpensePeriodTitle({ locale, period: selection.period })}
    />
  );
}

/**
 * One open view: its totals and records. The view's filter and (when submitted here) the search
 * are merged into one query, which the list and the totals share, so both describe the same
 * records. Saved views get the view actions menu.
 */
export function ViewExpensesPage(): ReactElement {
  const { activeSearch, clearSearch, reloadViews, views } = useExpensesOutletContext();
  const { selection, step, viewId } = useExpenseViewSelection();
  const { settings } = useRegional();
  const isSplit = useLayout() !== LayoutScale.Mobile;
  const search = searchForScope({ active: activeSearch, scope: viewId });
  const submission = search === null ? NO_SUBMISSION : (activeSearch?.submission ?? NO_SUBMISSION);

  const query = useMemo(
    () =>
      mergeExpenseListQueries({
        search: search === null ? null : toSearchExpenseListQuery(search),
        view: toSelectionExpenseListQuery({ selection, timeZone: settings.timeZone }),
      }),
    [search, selection, settings.timeZone],
  );
  const expenseList = useExpenseList({ query, submission });
  const summary = useExpenseSummary({ query, submission });
  const viewActions = useViewActions({
    areaRootPath: routes.expenses.root,
    editPath: createExpenseViewEditPath(viewId),
    reloadViews,
    viewId,
    views,
  });
  const actions =
    selection.kind === ExpenseSelectionKind.Custom ? <ViewActions {...viewActions.menu} /> : null;
  const isDeleteConfirmationOpen = viewActions.confirmation !== null;

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={actions}
        backTo={isSplit ? null : routes.expenses.root}
        onClearSearch={clearSearch}
        search={search}
        title={
          <ExpensePanelTitle
            locale={settings.locale}
            onStep={step}
            selection={selection}
            views={views}
          />
        }
      />
      {isDeleteConfirmationOpen && <DeleteViewConfirmation {...viewActions.confirmation} />}
      <ExpenseTotals onRetry={summary.reload} state={summary.state} summary={summary.value} />
      <ExpenseList
        emptyMessage={search === null ? EMPTY_VIEW_MESSAGE : EMPTY_SEARCH_MESSAGE}
        expenses={expenseList.records}
        onRetry={expenseList.reload}
        state={expenseList.state}
      />
      <LoadMoreButton
        hasMore={expenseList.hasMore}
        nextPageState={expenseList.nextPageState}
        onLoadMore={expenseList.loadMore}
      />
    </Box>
  );
}
