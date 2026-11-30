import {
  Alert,
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Heading,
  Space,
  Stack,
  Tone,
} from 'myralios-ui';
import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';
import { LoadState } from '../../../common/load-state/types';
import { readReturnTo } from '../../../common/navigation/return-to';
import { routes } from '../../../routes';
import { ExpenseEditor } from '../components/ExpenseEditor/ExpenseEditor';
import { useExpense } from '../hooks/useExpense';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import type { ExpenseDetailsState, ExpenseRecord } from '../types';

const PANEL_HEADING_ID = 'expense-details-title';
const PANEL_LABEL = 'Record';
// Only mounted under `:expenseId`, so a missing param means the route table is broken.
const MISSING_EXPENSE_ID = '';
const LOADING_TITLE = 'Loading record…';
const MISSING_TITLE = 'Record not found';
const FAILED_TITLE = 'Record';
const FAILURE_MESSAGE = 'Could not load the record.';
const MISSING_MESSAGE = 'This record does not exist or was deleted.';

interface ExpenseDetailsStatusProps extends ExpenseDetailsState {
  readonly backTo: string;
}

// Names the panel while there is no record to edit: loading, not found, or failed.
const resolveStatusTitle = ({ isMissing, state }: ExpenseDetailsState): string => {
  if (isMissing) {
    return MISSING_TITLE;
  }

  return state === LoadState.Failed ? FAILED_TITLE : LOADING_TITLE;
};

// The page without a record: a header with back, then a not-found note, a retry, or nothing
// while loading.
function ExpenseDetailsStatus({
  backTo,
  ...expenseDetails
}: ExpenseDetailsStatusProps): ReactElement {
  const { isMissing, reload, state } = expenseDetails;
  const hasFailed = !isMissing && state === LoadState.Failed;

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>{resolveStatusTitle(expenseDetails)}</Heading.H3>}
      />
      {isMissing && <PanelPlaceholder>{MISSING_MESSAGE}</PanelPlaceholder>}
      {hasFailed && (
        <Stack p={Space.S4}>
          <Alert
            action={
              <Button onClick={reload} variant={ButtonVariant.Secondary}>
                Retry
              </Button>
            }
            tone={Tone.Danger}
          >
            {FAILURE_MESSAGE}
          </Alert>
        </Stack>
      )}
    </Box>
  );
}

/**
 * `/expenses/:expenseId`: one record, always editable. Back returns to the list it was opened
 * from, or to `/expenses` when opened directly. A save swaps in the returned record (the editor
 * is keyed on `updatedAt`) and refreshes the header balance.
 */
export function ExpenseDetailsPage(): ReactElement {
  const { expenseId = MISSING_EXPENSE_ID } = useParams();
  const { state: navigationState } = useLocation();
  const { reloadBalance } = useExpensesOutletContext();
  const expenseDetails = useExpense(expenseId);
  const backTo = readReturnTo(navigationState) ?? routes.expenses.root;
  const { replaceExpense } = expenseDetails;

  const showSavedExpense = useCallback(
    (expense: ExpenseRecord): void => {
      replaceExpense(expense);
      reloadBalance();
    },
    [reloadBalance, replaceExpense],
  );

  if (expenseDetails.expense === null) {
    return <ExpenseDetailsStatus backTo={backTo} {...expenseDetails} />;
  }

  return (
    <Box aria-label={PANEL_LABEL} as="section" bordered surface={BoxSurface.Muted}>
      <ExpenseEditor
        backTo={backTo}
        expense={expenseDetails.expense}
        key={`${expenseDetails.expense.id}:${expenseDetails.expense.updatedAt}`}
        onSaved={showSavedExpense}
      />
    </Box>
  );
}
