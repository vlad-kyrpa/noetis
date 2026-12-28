import { CacheKey } from '../../../common/api/types';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { ExpensesClient } from '../types';
import { decodeExpense, decodeExpensePage, decodeExpenseSummary } from './decoders';
import { toExpenseHttpQuery } from './expense-list-http-query';
import { validateExpenseInput } from './validators';

const EXPENSES_MODULE_PATH = '/expenses';
const EXPENSES_ROOT = '';
// Static path, registered before `/:id` on the backend.
const SUMMARY_PATH = 'summary';
// Expenses link to no other records, so their mutations only affect their own reads.
const CHANGED_CACHE_KEYS: readonly CacheKey[] = [CacheKey.Expenses];

// Binds expense endpoints to a pre-authorised backend client; tokens and parsing live there.
const createExpensesClient = (client: BackendClient): ExpensesClient => ({
  create: (input) =>
    client.post({
      body: input,
      clearCacheKeys: CHANGED_CACHE_KEYS,
      decode: decodeExpense,
      path: EXPENSES_ROOT,
      validator: validateExpenseInput,
    }),
  // Reads one record for its details page.
  get: (id) =>
    client.get({
      cacheKey: CacheKey.Expenses,
      decode: decodeExpense,
      path: encodeURIComponent(id),
    }),
  // Reads one page of records; the cursor continues a previous page.
  list: ({ cursor, query }) =>
    client.get({
      cacheKey: CacheKey.Expenses,
      decode: decodeExpensePage,
      path: EXPENSES_ROOT,
      query: { ...toExpenseHttpQuery(query), cursor },
    }),
  summarize: (query) =>
    client.get({
      cacheKey: CacheKey.Expenses,
      decode: decodeExpenseSummary,
      path: SUMMARY_PATH,
      query: toExpenseHttpQuery(query),
    }),
  update: ({ id, input }) =>
    client.put({
      body: input,
      clearCacheKeys: CHANGED_CACHE_KEYS,
      decode: decodeExpense,
      path: encodeURIComponent(id),
      validator: validateExpenseInput,
    }),
});

// Use with `useModuleClient(expensesClientModule)` inside components and hooks.
export const expensesClientModule: ModuleClientDefinition<ExpensesClient> = {
  create: createExpensesClient,
  modulePath: EXPENSES_MODULE_PATH,
};
