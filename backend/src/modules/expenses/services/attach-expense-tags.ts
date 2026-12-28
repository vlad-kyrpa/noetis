import { eq, inArray } from 'drizzle-orm';
import { expenseTags, tags } from '../../../database/schema';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import type { AttachExpenseTagsParams, ExpenseRecord } from '../types';

/**
 * Adds the public tag labels to stored records in one query, whatever their count.
 * Takes at most 100 of them, the D1 limit of bound parameters, so list pages stay below it.
 */
export const attachExpenseTags = async <TRow extends { readonly id: string }>({
  database,
  rows,
}: AttachExpenseTagsParams<TRow>): Promise<readonly (TRow & Pick<ExpenseRecord, 'tags'>)[]> => {
  if (rows.length === 0) return [];
  const tagLabels = await database
    .select({ ownerId: expenseTags.expenseId, value: tags.label })
    .from(expenseTags)
    .innerJoin(tags, eq(expenseTags.tagId, tags.id))
    .where(
      inArray(
        expenseTags.expenseId,
        rows.map((expense) => expense.id),
      ),
    );
  const tagsByExpense = groupValuesByOwner(tagLabels);

  return rows.map((expense) => ({
    ...expense,
    tags: readOwnedValues({ valuesByOwner: tagsByExpense, ownerId: expense.id }),
  }));
};
