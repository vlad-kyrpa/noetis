import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { ExpensesClient } from '../types';
import { decodeExpense, decodeExpenseList, decodeExpenseSummary } from './decoders';
import { toExpenseHttpQuery } from './expense-list-http-query';
import { validateExpenseInput } from './validators';

const EXPENSES_MODULE_PATH = '/expenses';
const EXPENSES_ROOT = '';
// Static path, registered before `/:id` on the backend.
const SUMMARY_PATH = 'summary';

// Binds expense endpoints to a pre-authorised backend client; tokens and parsing live there.
const createExpensesClient = (client: BackendClient): ExpensesClient => ({
  create: (input) =>
    client.post({
      body: input,
      decode: decodeExpense,
      path: EXPENSES_ROOT,
      validator: validateExpenseInput,
    }),
  get: (id) => client.get({ decode: decodeExpense, path: encodeURIComponent(id) }),
  list: (query) =>
    client.get({
      decode: decodeExpenseList,
      path: EXPENSES_ROOT,
      query: toExpenseHttpQuery(query),
    }),
  summarize: (query) =>
    client.get({
      decode: decodeExpenseSummary,
      path: SUMMARY_PATH,
      query: toExpenseHttpQuery(query),
    }),
  update: ({ id, input }) =>
    client.put({
      body: input,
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
