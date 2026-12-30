import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { HTTP_CREATED } from '../../common/http-status';
import { success } from '../../common/utils/result';
import { eventServiceFactory } from '../services/event-service';
import type { EventInput } from '../types';
import { createEventInputSchema } from './event-schemas';

/** Gives the create handler its endpoint-specific validated request contract. */
export type CreateEventRequestContext = RequestContext<EventInput, EmptyObject, EmptyObject>;

/** Defines the accepted request shape for creating an event. */
export const createEventSchema: EndpointValidationSchema<EventInput, EmptyObject, EmptyObject> = {
  body: createEventInputSchema(() => new Date()),
  params: z.object({}),
  query: z.object({}),
};

/** Validates every request part required by the Event create endpoint. */
export const validateCreateEvent = validationMiddlewareFactory(createEventSchema);

/** Creates the handler that stores one already-validated event or series. */
export const createEventHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: CreateEventRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    const service = eventServiceFactory({
      database,
      userId: context.get('authPrincipal').userId,
      now: new Date(),
    });

    const result = success(await service.create(context.validatedReq.body));

    return context.json(result, HTTP_CREATED);
  });
