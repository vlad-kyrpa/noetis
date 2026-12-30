import { EventFrequency } from '../types';
import { EVENT_FREQUENCY_TO_SHORTEST_PERIOD_MS, MILLISECONDS_PER_DAY } from './event-periods';
import { shiftUtcMonths } from './shift-utc-months';

const MONTHS_PER_YEAR = 12;
const DAYS_PER_WEEK = 7;

/** The part of a repeat rule that decides when its days fall. */
export interface SlotTemplate {
  readonly startsAt: Date;
  readonly frequency: EventFrequency;
  readonly repeatUntil: Date | null;
}

/** Selects the slots starting inside the half-open window. */
export interface ListTemplateSlotsParams {
  readonly template: SlotTemplate;
  readonly from: Date;
  readonly to: Date;
}

/** Places one repeat counted from the series start. */
interface SlotPosition {
  readonly seriesStartsAt: Date;
  readonly index: number;
}

/** Computes one repeat of a series, or `null` when its date does not exist. */
type ResolveSlot = (position: SlotPosition) => Date | null;

/** Steps from the series start, never from the previous slot, so skipped dates cause no drift. */
const EVENT_FREQUENCY_TO_SLOT: Record<EventFrequency, ResolveSlot> = {
  [EventFrequency.Daily]: ({ seriesStartsAt, index }) =>
    new Date(seriesStartsAt.getTime() + index * MILLISECONDS_PER_DAY),
  [EventFrequency.Weekly]: ({ seriesStartsAt, index }) =>
    new Date(seriesStartsAt.getTime() + index * DAYS_PER_WEEK * MILLISECONDS_PER_DAY),
  [EventFrequency.Monthly]: ({ seriesStartsAt, index }) =>
    shiftUtcMonths({ instant: seriesStartsAt, months: index }),
  [EventFrequency.Yearly]: ({ seriesStartsAt, index }) =>
    shiftUtcMonths({ instant: seriesStartsAt, months: index * MONTHS_PER_YEAR }),
};

/** Lists when a series has a day inside the window. */
export const listTemplateSlots = ({
  template,
  from,
  to,
}: ListTemplateSlotsParams): readonly Date[] => {
  const { startsAt, frequency, repeatUntil } = template;
  const end = Math.min(to.getTime(), repeatUntil?.getTime() ?? to.getTime());
  const highestSlotCount = Math.max(
    0,
    Math.ceil((end - startsAt.getTime()) / EVENT_FREQUENCY_TO_SHORTEST_PERIOD_MS[frequency]),
  );

  return Array.from({ length: highestSlotCount }, (_, index) =>
    EVENT_FREQUENCY_TO_SLOT[frequency]({ seriesStartsAt: startsAt, index }),
  ).filter(
    (slot): slot is Date =>
      slot !== null && slot.getTime() >= from.getTime() && slot.getTime() < end,
  );
};
