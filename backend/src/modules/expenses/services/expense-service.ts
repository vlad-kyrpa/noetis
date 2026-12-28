import { and, eq, gte, inArray, like, lte, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { expenseTags, expenses } from '../../../database/schema';
import type { Database } from '../../Database';
import { collectionDiff } from '../../common/utils/collections';
import {
  EMPTY_LIST_PAGE,
  LIST_QUERY_LIMIT,
  createCursorCondition,
  createListOrder,
  sliceListPage,
} from '../../common/utils/list-pagination';
import { failure, success } from '../../common/utils/result';
import type { Result } from '../../common/utils/result';
import { hasAllTagsCondition } from '../../tags/services/has-all-tags-condition';
import { resolveRequiredTagIds } from '../../tags/services/required-tag-ids';
import { resolveTags } from '../../tags/services/resolve-tags';
import type { ViewType } from '../../views/types';
import type { ExpenseFilters, ExpenseRecord, ExpenseSummary, ExpensesService } from '../types';
import { attachExpenseTags } from './attach-expense-tags';

/** The saved-view type whose tags may scope an expense search. */
const EXPENSE_VIEW_TYPE: ViewType = 'expense';
const EXPENSE_LIST_ORDER = { sortColumn: expenses.createdAt, idColumn: expenses.id };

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

/** Completes one stored record with its public tag labels. */
const hydrateExpense = async (params: {
  readonly database: Database;
  readonly expense: typeof expenses.$inferSelect;
}): Promise<ExpenseRecord> => {
  const [hydrated] = await attachExpenseTags({
    database: params.database,
    rows: [params.expense],
  });
  if (hydrated === undefined) throw new Error('Expense tags were not attached');
  return hydrated;
};

/**
 * Turns filters into SQL conditions shared by the list and the summary, so both always describe
 * the same records; it fails when a requested tag or view cannot match anything.
 */
const resolveFilterConditions = async (params: {
  readonly database: Database;
  readonly filters: ExpenseFilters;
  readonly userId: string;
}): Promise<Result<readonly SQL[]>> => {
  const { database, filters, userId } = params;
  const requiredTagIdsResult = await resolveRequiredTagIds({
    database,
    directTagIds: [],
    labels: filters.tags,
    userId,
    viewId: filters.viewId,
    viewType: EXPENSE_VIEW_TYPE,
  });
  if (!requiredTagIdsResult.ok) return requiredTagIdsResult;
  const conditions = [
    eq(expenses.userId, userId),
    hasAllTagsCondition({
      linkRecordColumn: expenseTags.expenseId,
      linkTable: expenseTags,
      linkTagColumn: expenseTags.tagId,
      recordIdColumn: expenses.id,
      tagIds: requiredTagIdsResult.value,
    }),
    filters.from === undefined ? undefined : gte(expenses.createdAt, filters.from),
    filters.to === undefined ? undefined : lte(expenses.createdAt, filters.to),
    filters.text === undefined
      ? undefined
      : like(sql`lower(${expenses.description})`, `%${filters.text.toLowerCase()}%`),
  ].filter((condition) => condition !== undefined);
  return success(conditions);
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
      attachExpenseTags({
        database,
        rows: await database
          .select()
          .from(expenses)
          .where(and(eq(expenses.userId, userId), inArray(expenses.id, ids))),
      }),

    // Reads one bounded page, so a long history never exceeds the query limits.
    find: async ({ cursor, ...filters }) => {
      const conditionsResult = await resolveFilterConditions({ database, filters, userId });
      if (!conditionsResult.ok) return EMPTY_LIST_PAGE;
      const rows = await database
        .select()
        .from(expenses)
        .where(
          and(...conditionsResult.value, createCursorCondition({ ...EXPENSE_LIST_ORDER, cursor })),
        )
        .orderBy(...createListOrder(EXPENSE_LIST_ORDER))
        .limit(LIST_QUERY_LIMIT);
      const { pageRows, nextCursor } = sliceListPage({
        rows,
        readSortTime: (row) => row.createdAt,
      });
      return { records: await attachExpenseTags({ database, rows: pageRows }), nextCursor };
    },

    summarize: async (filters) => {
      const conditionsResult = await resolveFilterConditions({ database, filters, userId });
      if (!conditionsResult.ok) return EMPTY_SUMMARY;
      // Totals are computed by the database, so the balance never depends on what a page loaded.
      const totals = await database
        .select({
          count: sql<number>`count(*)`,
          gained: sql<number>`coalesce(sum(case when ${expenses.amount} > 0 then ${expenses.amount} else 0 end), 0)`,
          spent: sql<number>`coalesce(sum(case when ${expenses.amount} < 0 then -${expenses.amount} else 0 end), 0)`,
        })
        .from(expenses)
        .where(and(...conditionsResult.value))
        .get();
      const { count = 0, gained = 0, spent = 0 } = totals ?? {};
      return { balance: gained - spent, count, gained, spent };
    },
  };
};
