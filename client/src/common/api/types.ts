export type HttpQueryValue = boolean | number | string | null | undefined;

export type HttpQuery = Readonly<Record<string, HttpQueryValue>>;

export type HttpValidationIssues = Record<string, string>;

export type HttpBodyValidator<BodyType> = (body: BodyType) => HttpValidationIssues;

// Names a group of cached GET responses, so a mutation can drop exactly what it made stale.
export enum CacheKey {
  Tasks = 'tasks',
  Notes = 'notes',
  Expenses = 'expenses',
  Views = 'views',
}

export interface HttpRequestParams {
  headers?: HeadersInit;
  path: string;
  query?: HttpQuery;
}

export interface HttpBodyRequestParams<BodyType> extends HttpRequestParams {
  body: BodyType;
  validator: HttpBodyValidator<BodyType>;
}

// Accepted by every mutation: the cached groups it makes stale.
export interface HttpMutationOptions {
  readonly clearCacheKeys?: readonly CacheKey[];
}

export type HttpPostParams<BodyType> = HttpBodyRequestParams<BodyType> & HttpMutationOptions;

export type HttpPutParams<BodyType> = HttpBodyRequestParams<BodyType> & HttpMutationOptions;

// Caching is opt-in: a GET without a key always reaches the server.
export interface HttpGetParams extends HttpRequestParams {
  readonly cacheKey?: CacheKey;
}

// A DELETE may carry a validated JSON body (e.g. a list of ids) or no body at all.
export type HttpDeleteParams<BodyType = never> = (
  HttpRequestParams | HttpBodyRequestParams<BodyType>
) &
  HttpMutationOptions;

// Why a request never produced an HTTP response.
export enum HttpNotSentReason {
  Invalid,
  Network,
}

export interface HttpSentResult {
  readonly response: Response;
  readonly sent: true;
}

export interface HttpInvalidResult {
  readonly issues: HttpValidationIssues;
  readonly reason: HttpNotSentReason.Invalid;
  readonly sent: false;
}

// Only `fetch` itself rejecting lands here; bugs while building the request still throw.
export interface HttpNetworkFailureResult {
  readonly cause: unknown;
  readonly reason: HttpNotSentReason.Network;
  readonly sent: false;
}

export type HttpResponseResult = HttpSentResult | HttpNetworkFailureResult;

export type HttpBodyRequestResult = HttpResponseResult | HttpInvalidResult;

export type HttpPostResult = HttpBodyRequestResult;

export type HttpPutResult = HttpBodyRequestResult;

export type HttpDeleteResult = HttpBodyRequestResult;

export interface HttpMethods {
  delete: <BodyType = never>(params: HttpDeleteParams<BodyType>) => Promise<HttpDeleteResult>;
  get: (params: HttpGetParams) => Promise<HttpResponseResult>;
  post: <BodyType>(params: HttpPostParams<BodyType>) => Promise<HttpPostResult>;
  put: <BodyType>(params: HttpPutParams<BodyType>) => Promise<HttpPutResult>;
}

export type HttpRequestResult = HttpBodyRequestResult;

export enum ApiFailureKind {
  Validation,
  Unauthorized,
  Http,
  Network,
  Decode,
}

export type ApiFailure =
  | { readonly kind: ApiFailureKind.Validation; readonly issues: HttpValidationIssues }
  | { readonly kind: ApiFailureKind.Unauthorized; readonly message: string }
  | { readonly kind: ApiFailureKind.Http; readonly message: string; readonly status: number }
  | { readonly cause?: unknown; readonly kind: ApiFailureKind.Network }
  | { readonly kind: ApiFailureKind.Decode };

export type Decoder<Value> = (value: unknown) => Value | undefined;

// One page of a list endpoint; a `null` cursor means there are no further records.
export interface RecordPage<Value> {
  readonly nextCursor: string | null;
  readonly records: readonly Value[];
}

// Names which page of a list to read; without a cursor it is the first one.
export interface ListPageParams<Query> {
  readonly cursor?: string;
  readonly query: Query;
}

export enum HttpMethod {
  Delete = 'DELETE',
  Get = 'GET',
  Post = 'POST',
  Put = 'PUT',
}
