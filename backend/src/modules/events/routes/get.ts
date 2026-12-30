import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { eventServiceFactory } from '../services/event-service';
import type { EventListQuery } from '../types';
import { eventRangeSchema } from './event-schemas';

/** Represents the absence of a JSON body on the Event list endpoint. */
export type GetEventsBody = undefined;
/** Gives the list handler its endpoint-specific validated request contract. */
export type GetEventsRequestContext = RequestContext<GetEventsBody, EmptyObject, EventListQuery>;

/** Defines the accepted request shape for listing events. */
export const getEventsSchema: EndpointValidationSchema<GetEventsBody, EmptyObject, EventListQuery> =
  {
    body: z.undefined(),
    params: z.object({}),
    query: eventRangeSchema,
  };

/** Validates every request part required by the Event list endpoint. */
export const validateGetEvents = validationMiddlewareFactory(getEventsSchema);

/** Creates the handler that returns every event of one range. */
export const getEventsHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetEventsRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const service = eventServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
      now: new Date(),
    });
    return context.json(success(await service.find(context.validatedReq.query)));
  });
