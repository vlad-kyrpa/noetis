/** Holds the requested range end and the request time. */
export interface ResolveCreationHorizonParams {
  readonly rangeEnd: Date;
  readonly now: Date;
}

/** Bounds how many rows opening a far range can create. */
const CREATION_LIMIT_YEARS = 2;

/** Picks the exclusive instant up to which missing series days are created. */
export const resolveCreationHorizon = ({ rangeEnd, now }: ResolveCreationHorizonParams): Date => {
  const limit = new Date(now).setUTCFullYear(now.getUTCFullYear() + CREATION_LIMIT_YEARS);
  return new Date(Math.min(rangeEnd.getTime(), limit));
};
