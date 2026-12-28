import { eq, inArray } from 'drizzle-orm';
import { expenseTags, tags } from '../../../database/schema';
import type { Database } from '../../Database';
import { groupValuesByOwner, readOwnedValues } from '../../common/utils/owned-values';
import type { ExpenseRecord } from '../types';

/** Names the stored records to complete; at most 100, the D1 limit of bound parameters. */
export interface AttachExpenseTagsParams<TRow> {
  readonly database: Database;
  readonly rows: readonly TRow[];
}

/** Adds the public tag labels to stored records in one query, whatever their count. */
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
