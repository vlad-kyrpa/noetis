import type { events, eventTemplates } from '../../database/schema';
import type { Database } from '../Database';
import type { Success } from '../common/utils/result';

/**
 * Names how often a series repeats.
 * A const object stands in for an enum because the backend compiles with `erasableSyntaxOnly`.
 */
export const EventFrequency = {
  Daily: 'daily',
  Weekly: 'weekly',
  Monthly: 'monthly',
  Yearly: 'yearly',
} as const;
/** One repeat frequency. */
export type EventFrequency = (typeof EventFrequency)[keyof typeof EventFrequency];

/** Names how many days of a series an edit or removal touches. */
export const EventScope = {
  One: 'one',
  ThisAndLater: 'thisAndLater',
} as const;
/** One scope of a series change. */
export type EventScope = (typeof EventScope)[keyof typeof EventScope];

/** Names the expected reasons an event cannot be changed. */
export const EventError = {
  NotFound: 'Event not found',
  Conflict: 'The event was changed meanwhile, reload and try again',
} as const;
/** One expected event failure. */
export type EventError = (typeof EventError)[keyof typeof EventError];

/** Keeps the failure reason narrow, so each one maps to its own HTTP status. */
export interface EventFailure {
  readonly ok: false;
  readonly error: EventError;
}

/** Result of a change to a stored event. */
export type EventResult<T> = Success<T> | EventFailure;

/** Describes how an event repeats; `until` is exclusive. */
export interface EventRepeat {
  readonly frequency: EventFrequency;
  readonly until: Date | null;
}

/** Holds what a single day of an event can change. */
export interface EventDetails {
  readonly title: string;
  readonly description: string | null;
  readonly tags: readonly string[];
  readonly startsAt: Date;
  readonly endsAt: Date;
}

/** Defines the write model of a new event or of a day and all later ones. */
export interface EventInput extends EventDetails {
  readonly repeat: EventRepeat | null;
}

/** An event input that is known to repeat. */
export type SeriesInput = EventInput & { readonly repeat: EventRepeat };

/** Defines an edit; only a change of later days can touch the repeat rule. */
export type EventChange =
  | { readonly scope: typeof EventScope.One; readonly event: EventDetails }
  | { readonly scope: typeof EventScope.ThisAndLater; readonly event: EventInput };

/** Represents one event as the API returns it. */
export interface CalendarEvent extends EventDetails {
  readonly id: string;
  readonly userId: string;
  readonly repeat: EventRepeat | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Defines the filters of an event list; the range is half-open. */
export interface EventListQuery {
  readonly from: Date;
  readonly to: Date;
  readonly tags?: readonly string[];
}

/** Tells the client which day to show after a save. */
export interface EventStart {
  readonly startsAt: Date;
}

/** Identifies a removed event. */
export interface RemovedEvent {
  readonly id: string;
}

/** A stored one-time event or series day. */
export type StoredEvent = typeof events.$inferSelect;
/** A stored repeat rule. */
export type StoredEventTemplate = typeof eventTemplates.$inferSelect;
/** A stored event with its tag labels, as written to a backup. */
export type EventExportRecord = StoredEvent & Pick<EventDetails, 'tags'>;
/** A stored repeat rule with its tag labels, as written to a backup. */
export type EventTemplateExportRecord = StoredEventTemplate & Pick<EventDetails, 'tags'>;

/** Identifies the series a stored event belongs to and its original place in it. */
export interface EventSeries {
  readonly template: StoredEventTemplate;
  readonly slotAt: Date;
}

/** A stored event together with its series, as read before a change. */
export interface EventTarget {
  readonly event: StoredEvent;
  readonly series: EventSeries | null;
}

/** Defines the storage-agnostic behavior exposed by the Events module. */
export interface EventsService {
  find(query: EventListQuery): Promise<readonly CalendarEvent[]>;
  get(id: string): Promise<CalendarEvent | null>;
  create(input: EventInput): Promise<EventStart>;
  update(params: {
    readonly id: string;
    readonly change: EventChange;
  }): Promise<EventResult<EventStart>>;
  remove(params: {
    readonly id: string;
    readonly scope: EventScope;
  }): Promise<EventResult<RemovedEvent>>;
}

/** Binds the Events service to one user and one request time. */
export interface EventServiceParams {
  readonly database: Database;
  readonly userId: string;
  readonly now: Date;
}
