import { and, desc, eq, gte, inArray, like, lte, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { expenseTags, expenses, tags } from '../../../database/schema';
import type { Database } from '../../Database';
import { collectionDiff } from '../../common/utils/collections';
import { failure, success } from '../../common/utils/result';
import { hasAllTagsCondition } from '../../tags/services/has-all-tags-condition';
import { resolveRequiredTagIds } from '../../tags/services/required-tag-ids';
import { resolveTags } from '../../tags/services/resolve-tags';
import type { ViewType } from '../../views/types';
import type { ExpenseFilters, ExpenseRecord, ExpenseSummary, ExpensesService } from '../types';

/** The saved-view type whose tags may scope an expense search. */
const EXPENSE_VIEW_TYPE: ViewType = 'expense';

/** What a filter set that cannot match anything sums to. */
const EMPTY_SUMMARY: ExpenseSummary = { balance: 0, count: 0, gained: 0, spent: 0 };

/** Replaces the record's tag links after resolving labels to the user's tag records. */
const replaceTags = async (params: {
  readonly database: Database;
  readonly expenseId: string;
  readonly labels: readonly string[];
  readonly userId: string;
}): Promise<void> => {
  const { database, expenseId, labels, userId } = params;
  const [resolved, stored] = await Promise.all([
    resolveTags({ database, userId, labels }),
    database
      .select({ id: expenseTags.tagId })
      .from(expenseTags)
      .where(eq(expenseTags.expenseId, expenseId)),
  ]);
  const changes = collectionDiff({
    current: stored.map((tag) => tag.id),
    desired: resolved.map((tag) => tag.id),
  });
  await Promise.all([
    changes.removed.length === 0
      ? Promise.resolve()
      : database
          .delete(expenseTags)
          .where(
            and(eq(expenseTags.expenseId, expenseId), inArray(expenseTags.tagId, changes.removed)),
          ),
    ...changes.added.map((tagId) =>
      database.insert(expenseTags).values({ expenseId, tagId }).onConflictDoNothing(),
    ),
  ]);
};

/** Adds the public tag labels to a stored record. */
const hydrateExpense = async (params: {
  readonly database: Database;
  readonly expense: typeof expenses.$inferSelect;
}): Promise<ExpenseRecord> => {
  const { database, expense } = params;
  const tagRecords = await database
    .select({ label: tags.label })
    .from(expenseTags)
    .innerJoin(tags, eq(expenseTags.tagId, tags.id))
    .where(eq(expenseTags.expenseId, expense.id));
  return { ...expense, tags: tagRecords.map((tag) => tag.label) };
};

/**
 * Turns filters into SQL conditions shared by the list and the summary, so both always describe
 * the same records; `null` means a requested tag or view cannot match anything.
 */
const resolveFilterConditions = async (params: {
  readonly database: Database;
  readonly filters: ExpenseFilters;
  readonly userId: string;
}): Promise<readonly SQL[] | null> => {
  const { database, filters, userId } = params;
  const requiredTagIds = await resolveRequiredTagIds({
    database,
    directTagIds: [],
    labels: filters.tags,
    userId,
    viewId: filters.viewId,
    viewType: EXPENSE_VIEW_TYPE,
  });
  if (requiredTagIds === null) return null;
  return [
    eq(expenses.userId, userId),
    hasAllTagsCondition({
      linkRecordColumn: expenseTags.expenseId,
      linkTable: expenseTags,
      linkTagColumn: expenseTags.tagId,
      recordIdColumn: expenses.id,
      tagIds: requiredTagIds,
    }),
    filters.from === undefined ? undefined : gte(expenses.createdAt, filters.from),
    filters.to === undefined ? undefined : lte(expenses.createdAt, filters.to),
    filters.text === undefined
      ? undefined
      : like(sql`lower(${expenses.description})`, `%${filters.text.toLowerCase()}%`),
  ].filter((condition) => condition !== undefined);
};

/** Builds the documented Expenses service on top of the D1 database abstraction. */
export const expenseServiceFactory = (params: {
  readonly database: Database;
  readonly userId: string;
}): ExpensesService => {
  const { database, userId } = params;
  return {
    create: async (input) => {
      const id = crypto.randomUUID();
      const now = new Date();
      await database.insert(expenses).values({
        id,
        userId,
        amount: input.amount,
        description: input.description,
        createdAt: now,
        updatedAt: now,
      });
      await replaceTags({ database, expenseId: id, labels: input.tags, userId });
      const expense = await database
        .select()
        .from(expenses)
        .where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
        .get();
      if (expense === undefined) throw new Error('Created expense was not found');
      return hydrateExpense({ database, expense });
    },

    update: async ({ id, input }) => {
      const updated = await database
        .update(expenses)
        .set({ amount: input.amount, description: input.description, updatedAt: new Date() })
        .where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
        .returning();
      const expense = updated[0];
      if (expense === undefined) return failure('Expense not found');
      await replaceTags({ database, expenseId: id, labels: input.tags, userId });
      return success(await hydrateExpense({ database, expense }));
    },

    remove: async (ids) => {
      await database
        .delete(expenses)
        .where(and(eq(expenses.userId, userId), inArray(expenses.id, ids)));
    },

    get: async (ids) =>
      Promise.all(
        (
          await database
            .select()
            .from(expenses)
            .where(and(eq(expenses.userId, userId), inArray(expenses.id, ids)))
        ).map((expense) => hydrateExpense({ database, expense })),
      ),

    find: async (filters) => {
      const conditions = await resolveFilterConditions({ database, filters, userId });
      if (conditions === null) return [];
      const rows = await database
        .select()
        .from(expenses)
        .where(and(...conditions))
        .orderBy(desc(expenses.createdAt));
      return Promise.all(rows.map((expense) => hydrateExpense({ database, expense })));
    },

    summarize: async (filters) => {
      const conditions = await resolveFilterConditions({ database, filters, userId });
      if (conditions === null) return EMPTY_SUMMARY;
      // Totals are computed by the database, so the balance never depends on what a page loaded.
      const totals = await database
        .select({
          count: sql<number>`count(*)`,
          gained: sql<number>`coalesce(sum(case when ${expenses.amount} > 0 then ${expenses.amount} else 0 end), 0)`,
          spent: sql<number>`coalesce(sum(case when ${expenses.amount} < 0 then -${expenses.amount} else 0 end), 0)`,
        })
        .from(expenses)
        .where(and(...conditions))
        .get();
      const { count = 0, gained = 0, spent = 0 } = totals ?? {};
      return { balance: gained - spent, count, gained, spent };
    },
  };
};
