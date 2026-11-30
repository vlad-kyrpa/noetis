import { useCallback, useMemo, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { parseTagsText } from '../../../common/tags/tags-text';
import { NO_EXPENSE_FORM_FEEDBACK, toExpenseFormFeedback } from '../api/expense-form-feedback';
import { expensesClientModule } from '../api/expenses-client';
import { ExpenseFormState } from '../types';
import type {
  ExpenseDraft,
  ExpenseEditFormModel,
  ExpenseFormFeedback,
  UseExpenseEditFormParams,
} from '../types';
import {
  createExpenseEditDraft,
  hasExpenseDraftChanges,
  toExpenseInput,
} from '../views/expense-draft';

/**
 * Owns the always-editable record form. The draft starts as the saved record; remount it (keyed
 * on the saved version) to pick up a new saved record, so a save never fights with typing.
 */
export function useExpenseEditForm({
  expense,
  onSaved,
}: UseExpenseEditFormParams): ExpenseEditFormModel {
  const expensesClient = useModuleClient(expensesClientModule);
  const [draft, setDraft] = useState<ExpenseDraft>(() => createExpenseEditDraft(expense));
  const [feedback, setFeedback] = useState<ExpenseFormFeedback>(NO_EXPENSE_FORM_FEEDBACK);
  const [state, setState] = useState(ExpenseFormState.Ready);
  const tags = useMemo(() => parseTagsText(draft.tagsText), [draft.tagsText]);
  const isDirty = useMemo(() => hasExpenseDraftChanges({ draft, expense }), [draft, expense]);

  const updateDraft = useCallback((changes: Partial<ExpenseDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFeedback(NO_EXPENSE_FORM_FEEDBACK);
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    const inputResult = toExpenseInput({ draft });

    if (!inputResult.ok) {
      setFeedback(inputResult.error);
      return;
    }

    setState(ExpenseFormState.Submitting);
    setFeedback(NO_EXPENSE_FORM_FEEDBACK);
    const updateResult = await expensesClient.update({ id: expense.id, input: inputResult.value });
    setState(ExpenseFormState.Ready);

    if (updateResult.ok) {
      onSaved(updateResult.value);
      return;
    }

    setFeedback(toExpenseFormFeedback(updateResult.error));
  }, [draft, expense.id, expensesClient, onSaved]);

  return { draft, feedback, isDirty, state, submit, tags, updateDraft };
}
