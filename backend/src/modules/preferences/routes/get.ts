import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { preferencesServiceFactory } from '../services/preferences-service';

/** A stored document that fails validation is a server-side data fault. */
const HTTP_INTERNAL_SERVER_ERROR = 500;

/** Carries the browser zone, used only when the preferences do not exist yet. */
export interface GetPreferencesQuery {
  readonly timeZone?: string;
}
/** Gives the read handler its endpoint-specific validated request contract. */
export type GetPreferencesRequestContext = RequestContext<
  undefined,
  EmptyObject,
  GetPreferencesQuery
>;

/** Defines the accepted request shape; any zone text is allowed, as it only seeds a default. */
export const getPreferencesSchema: EndpointValidationSchema<
  undefined,
  EmptyObject,
  GetPreferencesQuery
> = {
  body: z.undefined(),
  params: z.object({}),
  query: z.object({ timeZone: z.string().optional() }),
};

/** Validates every request part required by the preferences read endpoint. */
export const validateGetPreferences = validationMiddlewareFactory(getPreferencesSchema);

/** Creates the handler that returns the caller's preferences, creating them on first use. */
export const getPreferencesHandler = (dependencies: RouteHandlerDependencies) =>
  validatedHandler(async (context: GetPreferencesRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const preferencesResult = await preferencesServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
    }).getOrCreate(context.validatedReq.query.timeZone);

    return preferencesResult.ok
      ? context.json(preferencesResult)
      : context.json(preferencesResult, HTTP_INTERNAL_SERVER_ERROR);
  });
