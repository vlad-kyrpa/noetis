import { HTTP_CONFLICT, HTTP_NOT_FOUND } from '../../common/http-status';
import { EventError } from '../types';

/** Gives every expected event failure its HTTP status. */
export const EVENT_ERROR_TO_STATUS = {
  [EventError.NotFound]: HTTP_NOT_FOUND,
  [EventError.Conflict]: HTTP_CONFLICT,
} as const satisfies Record<EventError, number>;
