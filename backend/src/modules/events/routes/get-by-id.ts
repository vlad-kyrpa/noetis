import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { failure, success } from '../../common/utils/result';
import { eventServiceFactory } from '../services/event-service';
import { EventError } from '../types';
import { EVENT_ERROR_TO_STATUS } from './event-error-status';
import { eventParamsSchema, type EventParams } from './event-schemas';

/** Represents the absence of a JSON body on the Event lookup endpoint. */
export type GetEventBody = undefined;
/** Gives the lookup handler its endpoint-specific validated request contract. */
export type GetEventRequestContext = RequestContext<GetEventBody, EventParams, EmptyObject>;

/** Defines the accepted request shape for looking up one event. */
export const getEventSchema: EndpointValidationSchema<GetEventBody, EventParams, EmptyObject> = {
  body: z.undefined(),
  params: eventParamsSchema,
  query: z.object({}),
};

/** Validates every request part required by the Event lookup endpoint. */
export const validateGetEvent = validationMiddlewareFactory(getEventSchema);

/** Creates the handler that looks up one already-validated Event identifier. */
export const getEventHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetEventRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const event = await eventServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
      now: new Date(),
    }).get(context.validatedReq.params.id);
    return event === null
      ? context.json(failure(EventError.NotFound), EVENT_ERROR_TO_STATUS[EventError.NotFound])
      : context.json(success(event));
  });
