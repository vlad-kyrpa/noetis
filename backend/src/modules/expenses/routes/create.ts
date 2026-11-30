import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import { type EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { HTTP_CREATED } from '../../common/http-status';
import { success } from '../../common/utils/result';
import { expenseServiceFactory } from '../services/expense-service';
import type { ExpenseInput } from '../types';
import { z } from 'zod';
import { tagLabelsSchema } from '../../tags/tag-labels-schema';

/** Represents the absence of path parameters on the create endpoint. */
export type CreateExpenseParams = EmptyObject;
/** Represents the absence of query parameters on the create endpoint. */
export type CreateExpenseQuery = EmptyObject;
/** Gives the create handler its endpoint-specific validated request contract. */
export type CreateExpenseRequestContext = RequestContext<
  ExpenseInput,
  CreateExpenseParams,
  CreateExpenseQuery
>;

/** A record is spent or gained money, so a zero amount carries no meaning. */
const NO_AMOUNT = 0;

/** Defines the expense write model: a non-zero whole number of minor units, text and tags. */
export const expenseInputSchema: z.ZodType<ExpenseInput> = z.object({
  amount: z
    .number()
    .int()
    .refine((amount) => Number.isSafeInteger(amount) && amount !== NO_AMOUNT),
  description: z
    .string()
    .trim()
    .nullable()
    .transform((description) => (description === '' ? null : description)),
  tags: tagLabelsSchema,
});

/** Defines the accepted request shape for creating an expense. */
export const createExpenseSchema: EndpointValidationSchema<
  ExpenseInput,
  CreateExpenseParams,
  CreateExpenseQuery
> = {
  body: expenseInputSchema,
  params: z.object({}),
  query: z.object({}),
};

/** Validates every request part required by the create endpoint. */
export const validateCreateExpense = validationMiddlewareFactory(createExpenseSchema);

/** Creates the handler that persists one already-validated expense record. */
export const createExpenseHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: CreateExpenseRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    return context.json(
      success(
        await expenseServiceFactory({
          database,
          userId: context.get('authPrincipal').userId,
        }).create(context.validatedReq.body),
      ),
      HTTP_CREATED,
    );
  });
