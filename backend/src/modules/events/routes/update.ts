import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { eventServiceFactory } from '../services/event-service';
import type { EventChange } from '../types';
import { EVENT_ERROR_TO_STATUS } from './event-error-status';
import { createEventUpdateSchema, eventParamsSchema, type EventParams } from './event-schemas';

/** Gives the update handler its endpoint-specific validated request contract. */
export type UpdateEventRequestContext = RequestContext<EventChange, EventParams, EmptyObject>;

/** Defines the accepted request shape for editing an event. */
export const updateEventSchema: EndpointValidationSchema<EventChange, EventParams, EmptyObject> = {
  body: createEventUpdateSchema(() => new Date()),
  params: eventParamsSchema,
  query: z.object({}),
};

/** Validates every request part required by the Event update endpoint. */
export const validateUpdateEvent = validationMiddlewareFactory(updateEventSchema);

/** Creates the handler that applies one already-validated edit. */
export const updateEventHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: UpdateEventRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const updateResult = await eventServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
      now: new Date(),
    }).update({ id: context.validatedReq.params.id, change: context.validatedReq.body });
    return updateResult.ok
      ? context.json(updateResult)
      : context.json(updateResult, EVENT_ERROR_TO_STATUS[updateResult.error]);
  });
