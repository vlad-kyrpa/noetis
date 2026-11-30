import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import { type EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { HTTP_NOT_FOUND } from '../../common/http-status';
import { failure, success } from '../../common/utils/result';
import { expenseServiceFactory } from '../services/expense-service';
import { z } from 'zod';

/** Defines the path parameters accepted by the Expense lookup endpoint. */
export interface GetExpenseParams {
  readonly id: string;
}

/** Represents the absence of a JSON body on the Expense lookup endpoint. */
export type GetExpenseBody = undefined;
/** Represents the absence of query parameters on the Expense lookup endpoint. */
export type GetExpenseQuery = EmptyObject;
/** Gives the lookup handler its endpoint-specific validated request contract. */
export type GetExpenseRequestContext = RequestContext<
  GetExpenseBody,
  GetExpenseParams,
  GetExpenseQuery
>;

/** Defines the accepted request shape for looking up one expense. */
export const getExpenseSchema: EndpointValidationSchema<
  GetExpenseBody,
  GetExpenseParams,
  GetExpenseQuery
> = {
  body: z.undefined(),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({}),
};

/** Validates every request part required by the Expense lookup endpoint. */
export const validateGetExpense = validationMiddlewareFactory(getExpenseSchema);

/** Creates the handler that looks up one already-validated Expense identifier. */
export const getExpenseHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetExpenseRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const expense = (
      await expenseServiceFactory({ database, userId: context.get('authPrincipal').userId }).get([
        context.validatedReq.params.id,
      ])
    )[0];
    return expense === undefined
      ? context.json(failure('Expense not found'), HTTP_NOT_FOUND)
      : context.json(success(expense));
  });
