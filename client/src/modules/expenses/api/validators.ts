import type { HttpValidationIssues } from '../../../common/api/types';
import type { ExpenseInput } from '../types';

const NO_AMOUNT = 0;

/** Mirrors the backend rule that a record moves a non-zero whole number of minor units. */
export const validateExpenseInput = ({ amount }: ExpenseInput): HttpValidationIssues =>
  Number.isSafeInteger(amount) && amount !== NO_AMOUNT ? {} : { amount: 'Enter an amount.' };
