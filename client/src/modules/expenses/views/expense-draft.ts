import { fail, ok } from '../../../common/result/result';
import type { Result } from '../../../common/result/types';
import { formatTagsText, parseTagsText } from '../../../common/tags/tags-text';
import { directionOf, formatAmountText, parseAmount } from '../money';
import { AmountIssue, ExpenseDirection } from '../types';
import type {
  CreateExpenseDraftParams,
  ExpenseDraft,
  ExpenseDraftParams,
  ExpenseFormFeedback,
  ExpenseInput,
  ExpenseRecord,
  ToExpenseInputParams,
} from '../types';

const EMPTY_FIELD = '';

// Wording of each amount problem, shown under the amount field.
const AMOUNT_ISSUE_TO_MESSAGE: Readonly<Record<AmountIssue, string>> = {
  [AmountIssue.Missing]: 'Enter an amount.',
  [AmountIssue.Invalid]: 'Use a number with up to two decimals, e.g. 12.50.',
  [AmountIssue.Zero]: 'The amount must be more than zero.',
  [AmountIssue.TooLarge]: 'The amount is too large.',
};

/** Seeds an empty spent record, with the tags of the view it is created from. */
export const createNewExpenseDraft = ({ defaults }: CreateExpenseDraftParams): ExpenseDraft => ({
  amountText: EMPTY_FIELD,
  description: EMPTY_FIELD,
  direction: ExpenseDirection.Spent,
  tagsText: formatTagsText(defaults.tags),
});

/** Seeds the editable fields from a saved record. */
export const createExpenseEditDraft = (expense: ExpenseRecord): ExpenseDraft => ({
  amountText: formatAmountText(expense.amount),
  description: expense.description ?? EMPTY_FIELD,
  direction: directionOf(expense.amount),
  tagsText: formatTagsText(expense.tags),
});

// Maps the optional description to its saved value: trimmed text, or null when blank.
const toOptionalText = (text: string): string | null => {
  const trimmed = text.trim();

  return trimmed === EMPTY_FIELD ? null : trimmed;
};

/** Builds the write model from the form, or the field issue that keeps it from being sent. */
export const toExpenseInput = ({
  draft,
}: ToExpenseInputParams): Result<ExpenseInput, ExpenseFormFeedback> => {
  const amountResult = parseAmount({ amountText: draft.amountText, direction: draft.direction });

  if (!amountResult.ok) {
    return fail({ issues: { amount: AMOUNT_ISSUE_TO_MESSAGE[amountResult.error] }, message: null });
  }

  return ok({
    amount: amountResult.value,
    description: toOptionalText(draft.description),
    tags: parseTagsText(draft.tagsText),
  });
};

// Tags are a set (the backend keeps no order), so they are compared sorted.
const toTagSetKey = (tags: readonly string[]): string => formatTagsText([...tags].sort());

/**
 * Compares what would be saved with what is saved. An amount that cannot be parsed yet counts
 * as a change, so Save stays offered and explains the problem instead of silently hiding.
 */
export const hasExpenseDraftChanges = ({ draft, expense }: ExpenseDraftParams): boolean => {
  const inputResult = toExpenseInput({ draft });

  if (!inputResult.ok) {
    return true;
  }

  const { amount, description, tags } = inputResult.value;
  const hasAmountChanged = amount !== expense.amount;
  const hasDescriptionChanged = description !== expense.description;
  const haveTagsChanged = toTagSetKey(tags) !== toTagSetKey(expense.tags);

  return hasAmountChanged || hasDescriptionChanged || haveTagsChanged;
};
