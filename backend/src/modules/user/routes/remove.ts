import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import { type EmptyObject, type RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { userServiceFactory } from '../services/user-service';
import { isOwnAccount } from './own-account';
import { z } from 'zod';

/** Defines the command accepted by the user delete endpoint. */
export interface RemoveUsersBody {
  readonly ids: readonly string[];
}
/** Represents the absence of path parameters on the user delete endpoint. */
export type RemoveUsersParams = EmptyObject;
/** Represents the absence of query parameters on the user delete endpoint. */
export type RemoveUsersQuery = EmptyObject;
/** Gives the delete handler its endpoint-specific validated request contract. */
export type RemoveUsersRequestContext = RequestContext<
  RemoveUsersBody,
  RemoveUsersParams,
  RemoveUsersQuery
>;

/** Defines the accepted request shape for deleting users. */
export const removeUsersSchema: EndpointValidationSchema<
  RemoveUsersBody,
  RemoveUsersParams,
  RemoveUsersQuery
> = {
  body: z.object({ ids: z.array(z.string().min(1)) }),
  params: z.object({}),
  query: z.object({}),
};

/** Validates every request part required by the user delete endpoint. */
export const validateRemoveUsers = validationMiddlewareFactory(removeUsersSchema);

/** Creates the handler that removes already-validated user identifiers. */
export const removeUsersHandler = (dependencies: RouteHandlerDependencies) =>
  validatedHandler(async (context: RemoveUsersRequestContext): Promise<Response> => {
    const body = context.validatedReq.body;
    const principalUserId = context.get('authPrincipal').userId;
    // Only the caller's own account can be removed; other ids are ignored like unknown ones.
    const ownIds = body.ids.filter((targetUserId) =>
      isOwnAccount({ principalUserId, targetUserId }),
    );
    if (ownIds.length > 0) {
      const database = dependencies.databaseFactory(context.env.DB);
      await userServiceFactory(database).remove(ownIds);
    }

    return context.json(success({ ids: ownIds }));
  });
