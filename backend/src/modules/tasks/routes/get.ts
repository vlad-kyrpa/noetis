import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import { type EmptyObject, RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { listCursorSchema } from '../../common/utils/list-pagination';
import { taskServiceFactory } from '../services/task-service';
import type { TaskListQuery } from '../types';
import { z } from 'zod';
import { tagsQuerySchema } from '../../tags/tags-query-schema';

/** Inclusive date bounds are plain calendar days, so they compare correctly as strings. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** Represents the absence of a JSON body on the Task list endpoint. */
export type GetTasksBody = undefined;
/** Represents the absence of path parameters on the Task list endpoint. */
export type GetTasksParams = EmptyObject;
/** Gives the list handler its endpoint-specific validated request contract. */
export type GetTasksRequestContext = RequestContext<GetTasksBody, GetTasksParams, TaskListQuery>;

/** Defines the accepted request shape for listing tasks. */
export const getTasksSchema: EndpointValidationSchema<GetTasksBody, GetTasksParams, TaskListQuery> =
  {
    body: z.undefined(),
    params: z.object({}),
    query: z.object({
      title: z.string().optional(),
      tagId: z.string().optional(),
      dueTo: z.string().optional(),
      dueFrom: z.string().regex(ISO_DATE_PATTERN).optional(),
      dueUntil: z.string().regex(ISO_DATE_PATTERN).optional(),
      viewId: z.string().min(1).optional(),
      tags: tagsQuerySchema.optional(),
      status: z.enum(['undone', 'inProgress', 'done']).optional(),
      cursor: listCursorSchema.optional(),
    }),
  };

/** Validates every request part required by the Task list endpoint. */
export const validateGetTasks = validationMiddlewareFactory(getTasksSchema);

/** Creates the handler that finds tasks using validated filters. */
export const getTasksHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetTasksRequestContext): Promise<Response> => {
    const database = dependencies.databaseFactory(context.env.DB);
    return context.json(
      success(
        await taskServiceFactory({ database, userId: context.get('authPrincipal').userId }).find(
          context.validatedReq.query,
        ),
      ),
    );
  });
