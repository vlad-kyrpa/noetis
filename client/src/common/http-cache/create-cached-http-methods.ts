import { createPathWithQuery } from '../api/http';
import { HttpNotSentReason } from '../api/types';
import type {
  CacheKey,
  HttpBodyRequestResult,
  HttpDeleteParams,
  HttpGetParams,
  HttpMethods,
  HttpPostParams,
  HttpPutParams,
  HttpResponseResult,
} from '../api/types';
import type { CachedHttpMethodsDependencies } from './types';

interface ClearAfterMutationParams {
  clearCacheKeys?: readonly CacheKey[];
  pendingMutation: Promise<HttpBodyRequestResult>;
}

// A truncated or non-JSON body would otherwise be replayed to every retry until it expires.
const hasJsonBody = (response: Response): Promise<boolean> =>
  response
    .clone()
    .json()
    .then(
      () => true,
      () => false,
    );

// Only a request stopped by validation is certain to have left the server untouched.
const mayHaveReachedServer = (mutationResult: HttpBodyRequestResult): boolean =>
  mutationResult.sent || mutationResult.reason === HttpNotSentReason.Network;

// Adds response caching to the transport: GETs with a key are reused, mutations clear keys.
export const createCachedHttpMethods = ({
  cache,
  methods,
}: CachedHttpMethodsDependencies): HttpMethods => {
  // Answers from the cache when possible, otherwise sends and remembers a successful response.
  const get = async (params: HttpGetParams): Promise<HttpResponseResult> => {
    const { cacheKey, path, query } = params;

    if (cacheKey === undefined) {
      return methods.get(params);
    }

    const url = createPathWithQuery({ path, query });
    const cachedResponse = cache.read({ cacheKey, url });

    if (cachedResponse !== undefined) {
      return { response: cachedResponse, sent: true };
    }

    const generation = cache.captureGeneration(cacheKey);
    const getResult = await methods.get(params);

    if (getResult.sent && getResult.response.ok && (await hasJsonBody(getResult.response))) {
      cache.store({ cacheKey, generation, response: getResult.response, url });
    }

    return getResult;
  };

  // Clears once the mutation has settled, so reads made meanwhile cannot outlive it.
  const clearAfterMutation = async ({
    clearCacheKeys = [],
    pendingMutation,
  }: ClearAfterMutationParams): Promise<HttpBodyRequestResult> => {
    const mutationResult = await pendingMutation;

    if (mayHaveReachedServer(mutationResult)) {
      cache.clearKeys(clearCacheKeys);
    }

    return mutationResult;
  };

  return {
    // Sends a DELETE and drops what it made stale.
    delete: <BodyType = never>(params: HttpDeleteParams<BodyType>) =>
      clearAfterMutation({
        clearCacheKeys: params.clearCacheKeys,
        pendingMutation: methods.delete(params),
      }),
    get,
    // Sends a POST and drops what it made stale.
    post: <BodyType>(params: HttpPostParams<BodyType>) =>
      clearAfterMutation({
        clearCacheKeys: params.clearCacheKeys,
        pendingMutation: methods.post(params),
      }),
    // Sends a PUT and drops what it made stale.
    put: <BodyType>(params: HttpPutParams<BodyType>) =>
      clearAfterMutation({
        clearCacheKeys: params.clearCacheKeys,
        pendingMutation: methods.put(params),
      }),
  };
};
