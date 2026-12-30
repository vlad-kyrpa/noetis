import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { eventServiceFactory } from '../services/event-service';
import type { EventScope } from '../types';
import { EVENT_ERROR_TO_STATUS } from './event-error-status';
import { eventParamsSchema, removeEventSchema, type EventParams } from './event-schemas';

/** Defines the command accepted by the Event delete endpoint. */
export interface RemoveEventBody {
  readonly scope: EventScope;
}

/** Gives the delete handler its endpoint-specific validated request contract. */
export type RemoveEventRequestContext = RequestContext<RemoveEventBody, EventParams, EmptyObject>;

/** Defines the accepted request shape for deleting an event. */
export const removeEventRequestSchema: EndpointValidationSchema<
  RemoveEventBody,
  EventParams,
  EmptyObject
> = {
  body: removeEventSchema,
  params: eventParamsSchema,
  query: z.object({}),
};

/** Validates every request part required by the Event delete endpoint. */
export const validateRemoveEvent = validationMiddlewareFactory(removeEventRequestSchema);

/** Creates the handler that removes one day, or it and all later ones. */
export const removeEventHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: RemoveEventRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const removalResult = await eventServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
      now: new Date(),
    }).remove({ id: context.validatedReq.params.id, scope: context.validatedReq.body.scope });
    return removalResult.ok
      ? context.json(removalResult)
      : context.json(removalResult, EVENT_ERROR_TO_STATUS[removalResult.error]);
  });
