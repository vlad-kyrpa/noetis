import {
  decodePageOf,
  isNullableString,
  isRecord,
  isStringArray,
} from '../../../common/api/decoders';
import type { Decoder, RecordPage } from '../../../common/api/types';
import type { ExpenseRecord, ExpenseSummary } from '../types';

// Narrows unknown JSON to a whole number, the wire shape of minor-unit amounts and counts.
const isWholeNumber = (value: unknown): value is number => Number.isSafeInteger(value);

/** Accepts a record only when every field has its wire type, so rows never see partial data. */
export const decodeExpense: Decoder<ExpenseRecord> = (value) => {
  if (!isRecord(value)) {
    return undefined;
  }

  const { amount, createdAt, description, id, tags, updatedAt, userId } = value;
  const hasIdentityFields = typeof id === 'string' && typeof userId === 'string';
  const hasTimestamps = typeof createdAt === 'string' && typeof updatedAt === 'string';
  const hasValueFields = isWholeNumber(amount) && isNullableString(description);
  const hasRecordFields = hasIdentityFields && hasTimestamps && hasValueFields;

  if (!hasRecordFields || !isStringArray(tags)) {
    return undefined;
  }

  return { amount, createdAt, description, id, tags, updatedAt, userId };
};

/** Accepts a page only when every row decodes; one bad row rejects the whole page. */
export const decodeExpensePage: Decoder<RecordPage<ExpenseRecord>> = decodePageOf(decodeExpense);

/** Accepts the totals only when every one is a whole number of minor units. */
export const decodeExpenseSummary: Decoder<ExpenseSummary> = (value) => {
  if (!isRecord(value)) {
    return undefined;
  }

  const { balance, count, gained, spent } = value;
  const hasTotals = isWholeNumber(balance) && isWholeNumber(gained) && isWholeNumber(spent);

  return hasTotals && isWholeNumber(count) ? { balance, count, gained, spent } : undefined;
};
