import type { LoadState } from '../../../../common/load-state/types';
import type { CalendarEvent, EventDay } from '../../types';

/** The days of a period and the state of their load. */
export interface EventListProps {
  readonly days: readonly EventDay[];
  readonly onRetry: () => void;
  readonly state: LoadState;
}

/** The event of one row. */
export interface EventRowProps {
  readonly event: CalendarEvent;
}

/** The day of one section. */
export interface EventDaySectionProps {
  readonly day: EventDay;
}
