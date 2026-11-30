import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import { type EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { expenseServiceFactory } from '../services/expense-service';
import type { ExpenseFilters } from '../types';
import { z } from 'zod';
import { expenseFiltersSchema } from './filters-schema';

/** Represents the absence of a JSON body on the Expense summary endpoint. */
export type GetExpenseSummaryBody = undefined;
/** Represents the absence of path parameters on the Expense summary endpoint. */
export type GetExpenseSummaryParams = EmptyObject;
/** Gives the summary handler its endpoint-specific validated request contract. */
export type GetExpenseSummaryRequestContext = RequestContext<
  GetExpenseSummaryBody,
  GetExpenseSummaryParams,
  ExpenseFilters
>;

/** Takes the same filters as the list; without any it totals every record (the balance). */
export const getExpenseSummarySchema: EndpointValidationSchema<
  GetExpenseSummaryBody,
  GetExpenseSummaryParams,
  ExpenseFilters
> = {
  body: z.undefined(),
  params: z.object({}),
  query: expenseFiltersSchema,
};

/** Validates every request part required by the Expense summary endpoint. */
export const validateGetExpenseSummary = validationMiddlewareFactory(getExpenseSummarySchema);

/** Creates the handler that totals spent, gained and balance for validated filters. */
export const getExpenseSummaryHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetExpenseSummaryRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    return context.json(
      success(
        await expenseServiceFactory({
          database,
          userId: context.get('authPrincipal').userId,
        }).summarize(context.validatedReq.query),
      ),
    );
  });
