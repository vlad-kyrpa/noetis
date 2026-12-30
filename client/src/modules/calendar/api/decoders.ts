import {
  decodeListOf,
  isNullableString,
  isRecord,
  isStringArray,
} from '../../../common/api/decoders';
import type { Decoder } from '../../../common/api/types';
import { EventFrequency } from '../types';
import type { CalendarEvent, EventRepeat, RemovedEvent, SavedEvent } from '../types';

const EVENT_FREQUENCIES: ReadonlySet<unknown> = new Set(Object.values(EventFrequency));

// Accepts only the frequencies the client knows how to show.
const isEventFrequency = (value: unknown): value is EventFrequency => EVENT_FREQUENCIES.has(value);

// Accepts only strings that name an instant, so later date arithmetic cannot fail.
const isInstant = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

// Narrows the repeat rule of a series.
const isEventRepeat = (value: unknown): value is EventRepeat =>
  isRecord(value) &&
  isEventFrequency(value.frequency) &&
  (value.until === null || isInstant(value.until));

// Accepts an event only when every field has its wire type.
export const decodeEvent: Decoder<CalendarEvent> = (value) => {
  if (!isRecord(value)) {
    return undefined;
  }

  const { createdAt, description, endsAt, id, repeat, startsAt, tags, title } = value;
  const { updatedAt, userId } = value;
  const hasIdentity = typeof id === 'string' && typeof userId === 'string';
  const hasTimestamps = typeof createdAt === 'string' && typeof updatedAt === 'string';
  const hasText = typeof title === 'string' && isNullableString(description);
  const hasTimes = isInstant(startsAt) && isInstant(endsAt);
  const hasRepeat = repeat === null || isEventRepeat(repeat);

  if (!hasIdentity || !hasTimestamps || !hasText || !hasTimes || !hasRepeat) {
    return undefined;
  }

  if (!isStringArray(tags)) {
    return undefined;
  }

  return {
    createdAt,
    description,
    endsAt,
    id,
    repeat,
    startsAt,
    tags,
    title,
    updatedAt,
    userId,
  };
};

/** Accepts the plain array of a range only when every event decodes. */
export const decodeEventList: Decoder<readonly CalendarEvent[]> = decodeListOf(decodeEvent);

// Reads where the backend put a created or edited event.
export const decodeSavedEvent: Decoder<SavedEvent> = (value) =>
  isRecord(value) && isInstant(value.startsAt) ? { startsAt: value.startsAt } : undefined;

// Reads the id echoed back by the delete endpoint.
export const decodeRemovedEvent: Decoder<RemovedEvent> = (value) =>
  isRecord(value) && typeof value.id === 'string' ? { id: value.id } : undefined;

// Reads the label of one tag record.
const decodeTagLabel: Decoder<string> = (value) =>
  isRecord(value) && typeof value.label === 'string' ? value.label : undefined;

/** The tag list reduced to the labels the filter offers. */
export const decodeTagLabels: Decoder<readonly string[]> = decodeListOf(decodeTagLabel);
