import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { preferencesServiceFactory } from '../services/preferences-service';
import { userPreferencesSchema } from '../services/preferences-settings';
import type { UserPreferences } from '../types';

/** Gives the update handler its endpoint-specific validated request contract. */
export type UpdatePreferencesRequestContext = RequestContext<
  UserPreferences,
  EmptyObject,
  EmptyObject
>;

/** Defines the accepted request shape for replacing the preferences. */
export const updatePreferencesSchema: EndpointValidationSchema<
  UserPreferences,
  EmptyObject,
  EmptyObject
> = { body: userPreferencesSchema, params: z.object({}), query: z.object({}) };

/** Validates every request part required by the preferences update endpoint. */
export const validateUpdatePreferences = validationMiddlewareFactory(updatePreferencesSchema);

/** Creates the handler that replaces the caller's already-validated preferences. */
export const updatePreferencesHandler = (dependencies: RouteHandlerDependencies) =>
  validatedHandler(async (context: UpdatePreferencesRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const preferences = await preferencesServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
    }).update(context.validatedReq.body);

    return context.json(success(preferences));
  });
