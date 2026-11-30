import { Heading, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import { PanelHeader } from '../../../../common/components/PanelHeader/PanelHeader';
import { RecordTimestamps } from '../../../../common/components/RecordTimestamps/RecordTimestamps';
import { useRegional } from '../../../../common/regional/useRegional';
import { useExpenseEditForm } from '../../hooks/useExpenseEditForm';
import { formatSignedMoney } from '../../money';
import { ExpenseForm } from '../ExpenseForm/ExpenseForm';
import type { ExpenseFormLabels } from '../ExpenseForm/types';
import type { ExpenseEditorProps } from './types';

const HEADING_ID = 'expense-editor-title';
const EDIT_EXPENSE_LABELS: ExpenseFormLabels = { submit: 'Save', submitting: 'Saving…' };

/**
 * One record as an always-editable page: its saved signed amount on top, the fields, then its
 * timestamps. Save stays disabled until something differs from the saved record.
 */
export function ExpenseEditor({ backTo, expense, onSaved }: ExpenseEditorProps): ReactElement {
  const { settings } = useRegional();
  const form = useExpenseEditForm({ expense, onSaved });
  const title = formatSignedMoney({ amount: expense.amount, locale: settings.locale });

  return (
    <>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={HEADING_ID}>{title}</Heading.H3>}
      />
      <Stack gap={Space.S6} p={Space.S4}>
        <ExpenseForm
          form={form}
          isSubmitAllowed={form.isDirty}
          labels={EDIT_EXPENSE_LABELS}
          onCancel={null}
        />
        <RecordTimestamps createdAt={expense.createdAt} updatedAt={expense.updatedAt} />
      </Stack>
    </>
  );
}
