import { Box, BoxSurface, Heading, Space, Stack } from 'myralios-ui';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { readReturnTo } from '../../../common/navigation/return-to';
import { routes } from '../../../routes';
import { ExpenseForm } from '../components/ExpenseForm/ExpenseForm';
import type { ExpenseFormLabels } from '../components/ExpenseForm/types';
import { useCreateExpenseForm } from '../hooks/useCreateExpenseForm';
import { useExpensesOutletContext } from '../hooks/useExpensesOutletContext';
import { resolveExpenseDraftDefaults } from '../views/expense-draft-defaults';

const PANEL_HEADING_ID = 'create-expense-title';
const CREATE_EXPENSE_LABELS: ExpenseFormLabels = { submit: 'Add record', submitting: 'Adding…' };

/**
 * `/expenses/new`, opened by + from any expense list. A saved view prefills its tags. Adding or
 * cancelling returns to that list, which refetches on mount; the header balance refreshes too.
 */
export function CreateExpensePage(): ReactElement {
  const { reloadBalance, views } = useExpensesOutletContext();
  const { state: navigationState } = useLocation();
  const navigate = useNavigate();
  const returnTo = readReturnTo(navigationState);
  const origin = returnTo ?? routes.expenses.root;

  // Seeded once: later view list reloads must not overwrite what the user already typed.
  const [defaults] = useState(() => resolveExpenseDraftDefaults({ returnTo, views: views.views }));

  const returnToOrigin = useCallback((): void => {
    void navigate(origin);
  }, [navigate, origin]);

  const finishCreate = useCallback((): void => {
    reloadBalance();
    returnToOrigin();
  }, [reloadBalance, returnToOrigin]);

  const form = useCreateExpenseForm({ defaults, onCreated: finishCreate });

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={null}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>Add record</Heading.H3>}
      />
      <Stack p={Space.S4}>
        <ExpenseForm
          form={form}
          isSubmitAllowed
          labels={CREATE_EXPENSE_LABELS}
          onCancel={returnToOrigin}
        />
      </Stack>
    </Box>
  );
}
