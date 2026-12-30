/** A write created a new record. */
export const HTTP_CREATED = 201;

/** The record does not exist or belongs to another user; both answer the same. */
export const HTTP_NOT_FOUND = 404;

/** The record changed since it was read, so nothing was written. */
export const HTTP_CONFLICT = 409;
