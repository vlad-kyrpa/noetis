import type { ApiDependencies } from '../api';
import { accessAuthenticationMiddleware } from '../auth/middleware/auth-middleware';
import { createExpenseHandler, validateCreateExpense } from './routes/create';
import { getExpenseHandler, validateGetExpense } from './routes/get-by-id';
import { getExpensesHandler, validateGetExpenses } from './routes/get';
import { removeExpensesHandler, validateRemoveExpenses } from './routes/remove';
import { getExpenseSummaryHandler, validateGetExpenseSummary } from './routes/summary';
import { updateExpenseHandler, validateUpdateExpense } from './routes/update';

/** Connects each Expenses handler factory to its public HTTP path. */
export const registerExpensesRoutes = (dependencies: ApiDependencies): void => {
  const { app, databaseFactory } = dependencies;
  app.post(
    '/api/expenses',
    accessAuthenticationMiddleware,
    validateCreateExpense,
    createExpenseHandler({ databaseFactory }),
  );
  app.get(
    '/api/expenses',
    accessAuthenticationMiddleware,
    validateGetExpenses,
    getExpensesHandler({ databaseFactory }),
  );
  // Registered before `/:id`, so `summary` is never read as an identifier.
  app.get(
    '/api/expenses/summary',
    accessAuthenticationMiddleware,
    validateGetExpenseSummary,
    getExpenseSummaryHandler({ databaseFactory }),
  );
  app.get(
    '/api/expenses/:id',
    accessAuthenticationMiddleware,
    validateGetExpense,
    getExpenseHandler({ databaseFactory }),
  );
  app.put(
    '/api/expenses/:id',
    accessAuthenticationMiddleware,
    validateUpdateExpense,
    updateExpenseHandler({ databaseFactory }),
  );
  app.delete(
    '/api/expenses',
    accessAuthenticationMiddleware,
    validateRemoveExpenses,
    removeExpensesHandler({ databaseFactory }),
  );
};
