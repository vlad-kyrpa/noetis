import { z } from 'zod';
import { tagLabelsSchema } from '../../tags/tag-labels-schema';
import { tagsQuerySchema } from '../../tags/tags-query-schema';
import {
  EventFrequency,
  EventScope,
  type EventChange,
  type EventDetails,
  type EventInput,
  type EventListQuery,
} from '../types';
import {
  EVENT_FREQUENCY_TO_SHORTEST_PERIOD_MS,
  MILLISECONDS_PER_DAY,
} from '../utils/event-periods';

/** Supplies the current time, so rules about the past can be tested. */
export type ReadNow = () => Date;

/** Bounds the size of one unpaged event list. */
const MAX_RANGE_MS = 32 * MILLISECONDS_PER_DAY;
/** Bounds how many past days one new series can create. */
const MAX_REPEAT_AGE_YEARS = 10;

/** Reads a UTC instant from its wire form. */
const instantSchema = z.iso.datetime({ abort: true }).transform((text) => new Date(text));

const eventDetailsShape = {
  title: z.string().trim().min(1),
  description: z
    .string()
    .trim()
    .nullable()
    .transform((description) => (description === '' ? null : description)),
  tags: tagLabelsSchema,
  startsAt: instantSchema,
  endsAt: instantSchema,
};

const repeatSchema = z
  .object({ frequency: z.enum(EventFrequency), until: instantSchema.nullable() })
  .nullable();

/** A block of time must take some time. */
const isEndAfterStart = ({ startsAt, endsAt }: EventDetails): boolean =>
  endsAt.getTime() > startsAt.getTime();

/** Repeats of one series must not overlap each other. */
const isBlockWithinPeriod = ({ startsAt, endsAt, repeat }: EventInput): boolean =>
  repeat === null ||
  endsAt.getTime() - startsAt.getTime() <= EVENT_FREQUENCY_TO_SHORTEST_PERIOD_MS[repeat.frequency];

/** A repeat that ends before it starts would have no days. */
const isRepeatEndAfterStart = ({ startsAt, repeat }: EventInput): boolean =>
  repeat === null || repeat.until === null || repeat.until.getTime() > startsAt.getTime();

/** Builds the check that keeps a series from starting too far back. */
const createRepeatAgeCheck =
  (readNow: ReadNow): ((input: EventInput) => boolean) =>
  ({ startsAt, repeat }) => {
    const now = readNow();
    const earliestStart = new Date(now).setUTCFullYear(now.getUTCFullYear() - MAX_REPEAT_AGE_YEARS);
    return repeat === null || startsAt.getTime() >= earliestStart;
  };

const eventDetailsSchema: z.ZodType<EventDetails> = z
  .object(eventDetailsShape)
  .refine(isEndAfterStart, { message: 'The end must be after the start' });

/** Defines a new event, or a day and all later ones. */
export const createEventInputSchema = (readNow: ReadNow): z.ZodType<EventInput> =>
  z
    .object({ ...eventDetailsShape, repeat: repeatSchema })
    .refine(isEndAfterStart, { message: 'The end must be after the start' })
    .refine(isBlockWithinPeriod, {
      message: 'A repeating event must not be longer than its period',
    })
    .refine(isRepeatEndAfterStart, { message: 'The repeat must end after the start' })
    .refine(createRepeatAgeCheck(readNow), {
      message: 'A repeating event can start at most 10 years ago',
    });

/** Defines both edit scopes. */
export const createEventUpdateSchema = (readNow: ReadNow): z.ZodType<EventChange> =>
  z.discriminatedUnion('scope', [
    z.object({ scope: z.literal(EventScope.One), event: eventDetailsSchema }),
    z.object({
      scope: z.literal(EventScope.ThisAndLater),
      event: createEventInputSchema(readNow),
    }),
  ]);

/** Defines the list query. */
export const eventRangeSchema: z.ZodType<EventListQuery> = z
  .object({ from: instantSchema, to: instantSchema, tags: tagsQuerySchema.optional() })
  .refine(({ from, to }) => to.getTime() > from.getTime(), {
    message: 'The range must end after it starts',
  })
  .refine(({ from, to }) => to.getTime() - from.getTime() <= MAX_RANGE_MS, {
    message: 'The range must not be longer than 32 days',
  });

/** Defines the command accepted by the delete endpoint. */
export const removeEventSchema = z.object({ scope: z.enum(EventScope) });

/** Defines the path parameters of the single-event endpoints. */
export interface EventParams {
  readonly id: string;
}

/** Requires the identifier of a single-event endpoint. */
export const eventParamsSchema: z.ZodType<EventParams> = z.object({ id: z.string().min(1) });
