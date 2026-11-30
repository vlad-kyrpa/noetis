import { useCallback, useMemo, useState } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { parseTagsText } from '../../../common/tags/tags-text';
import { NO_EXPENSE_FORM_FEEDBACK, toExpenseFormFeedback } from '../api/expense-form-feedback';
import { expensesClientModule } from '../api/expenses-client';
import { ExpenseFormState } from '../types';
import type {
  ExpenseDraft,
  ExpenseFormFeedback,
  ExpenseFormModel,
  UseCreateExpenseFormParams,
} from '../types';
import { createNewExpenseDraft, toExpenseInput } from '../views/expense-draft';

/**
 * Owns the create form: the typed fields, the saved form of the tags, feedback, and submit. An
 * amount that cannot be parsed is reported on its field without a request.
 */
export function useCreateExpenseForm({
  defaults,
  onCreated,
}: UseCreateExpenseFormParams): ExpenseFormModel {
  const expensesClient = useModuleClient(expensesClientModule);
  const [draft, setDraft] = useState<ExpenseDraft>(() => createNewExpenseDraft({ defaults }));
  const [feedback, setFeedback] = useState<ExpenseFormFeedback>(NO_EXPENSE_FORM_FEEDBACK);
  const [state, setState] = useState(ExpenseFormState.Ready);
  const tags = useMemo(() => parseTagsText(draft.tagsText), [draft.tagsText]);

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
    const createResult = await expensesClient.create(inputResult.value);
    setState(ExpenseFormState.Ready);

    if (createResult.ok) {
      onCreated(createResult.value);
      return;
    }

    setFeedback(toExpenseFormFeedback(createResult.error));
  }, [draft, expensesClient, onCreated]);

  return { draft, feedback, state, submit, tags, updateDraft };
}
