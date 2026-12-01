import { z } from 'zod';
import {
  type EndpointValidationSchema,
  type RequestContext,
  validatedHandler,
  validationMiddlewareFactory,
} from '../../common/middleware/validationMiddleware';
import type { RouteHandlerDependencies } from '../../common/types';
import { success } from '../../common/utils/result';
import { EXPORT_COLLECTION_TO_PAGE_LOADER } from '../services/export-page-loaders';
import { ExportCollection } from '../types';

/** Defines the path parameters accepted by the export page endpoint. */
export interface GetExportPageParams {
  readonly collection: ExportCollection;
}

/** Defines the query accepted by the export page endpoint. */
export interface GetExportPageQuery {
  readonly cursor?: string;
}

/** Represents the absence of a JSON body on the export page endpoint. */
export type GetExportPageBody = undefined;
/** Gives the export page handler its endpoint-specific validated request contract. */
export type GetExportPageRequestContext = RequestContext<
  GetExportPageBody,
  GetExportPageParams,
  GetExportPageQuery
>;

/** Rejects unknown collections and empty cursors before any query runs. */
export const getExportPageSchema: EndpointValidationSchema<
  GetExportPageBody,
  GetExportPageParams,
  GetExportPageQuery
> = {
  body: z.undefined(),
  params: z.object({ collection: z.enum(ExportCollection) }),
  query: z.object({ cursor: z.string().min(1).optional() }),
};

/** Validates every request part required by the export page endpoint. */
export const validateGetExportPage = validationMiddlewareFactory(getExportPageSchema);

/** Creates the handler that returns one bounded page of the caller's collection. */
export const getExportPageHandler = (
  dependencies: RouteHandlerDependencies,
): ReturnType<typeof validatedHandler> =>
  validatedHandler(async (context: GetExportPageRequestContext): Promise<Response> => {
    const { params, query } = context.validatedReq;
    const loadExportPage = EXPORT_COLLECTION_TO_PAGE_LOADER[params.collection];
    return context.json(
      success(
        await loadExportPage({
          database: dependencies.databaseFactory(context.env.DB),
          userId: context.get('authPrincipal').userId,
          cursor: query.cursor,
        }),
      ),
    );
  });
