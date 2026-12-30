import type { HttpValidationIssues } from '../../common/api/types';
import type { BackendResult } from '../../common/backend-client/types';
import type { IsoDate, PeriodDirection, Weekday } from '../../common/regional/types';

export type EventId = string;

// How often a repeating event comes back.
export enum EventFrequency {
  Daily = 'daily',
  Weekly = 'weekly',
  Monthly = 'monthly',
  Yearly = 'yearly',
}

// Which part of a series a change applies to.
export enum EventScope {
  One = 'one',
  ThisAndLater = 'thisAndLater',
}

export enum CalendarPeriodKind {
  Week = 'week',
  Month = 'month',
}

export interface EventRepeat {
  readonly frequency: EventFrequency;
  // Exclusive ISO 8601 instant; `null` repeats without end.
  readonly until: string | null;
}

// The fields one day of an event owns; instants are ISO 8601 UTC strings.
export interface EventDetailsInput {
  readonly description: string | null;
  readonly endsAt: string;
  readonly startsAt: string;
  readonly tags: readonly string[];
  readonly title: string;
}

export interface EventInput extends EventDetailsInput {
  readonly repeat: EventRepeat | null;
}

export interface CalendarEvent extends EventInput {
  readonly createdAt: string;
  readonly id: EventId;
  readonly updatedAt: string;
  readonly userId: string;
}

export type EventUpdate =
  | { readonly scope: EventScope.One; readonly event: EventDetailsInput }
  | { readonly scope: EventScope.ThisAndLater; readonly event: EventInput };

// A series change replaces rows, so a save answers with where the event is, not with an id.
export interface SavedEvent {
  readonly startsAt: string;
}

export interface RemovedEvent {
  readonly id: EventId;
}

export interface EventListQuery {
  readonly from: string;
  readonly tags: readonly string[];
  readonly to: string;
}

export interface CreateEventParams {
  // A new series may not start before this instant.
  readonly earliestRepeatStart: Date;
  readonly input: EventInput;
}

export interface UpdateEventParams {
  readonly earliestRepeatStart: Date;
  readonly id: EventId;
  readonly update: EventUpdate;
}

export interface RemoveEventParams {
  readonly id: EventId;
  readonly scope: EventScope;
}

export interface EventsClient {
  readonly create: (params: CreateEventParams) => BackendResult<SavedEvent>;
  readonly get: (id: EventId) => BackendResult<CalendarEvent>;
  readonly list: (query: EventListQuery) => BackendResult<readonly CalendarEvent[]>;
  readonly remove: (params: RemoveEventParams) => BackendResult<RemovedEvent>;
  readonly update: (params: UpdateEventParams) => BackendResult<SavedEvent>;
}

export interface TagLabelsClient {
  readonly list: () => BackendResult<readonly string[]>;
}

export interface ValidateEventParams {
  readonly earliestRepeatStart: Date;
  readonly input: EventDetailsInput | EventInput;
}

export interface EventFormFeedback {
  readonly issues: HttpValidationIssues;
  readonly message: string | null;
}

// The form's fields as typed; dates and times are local to the regional time zone.
export interface EventDraft {
  readonly description: string;
  readonly endDate: string;
  readonly endTime: string;
  // `null` does not repeat.
  readonly frequency: EventFrequency | null;
  // The last local day of a series; blank repeats without end.
  readonly lastDay: string;
  readonly startDate: string;
  readonly startTime: string;
  readonly tagsText: string;
  readonly title: string;
}

export interface CreateEventDraftParams {
  readonly event: CalendarEvent;
  readonly timeZone: string;
}

export interface CreateNewEventDraftParams {
  readonly date: IsoDate;
  readonly tags: readonly string[];
}

export interface ToEventInputParams {
  readonly draft: EventDraft;
  // The event being edited, whose instants are kept while its fields are unchanged.
  readonly savedEvent: CalendarEvent | null;
  readonly timeZone: string;
}

export interface EventDraftComparisonParams {
  readonly draft: EventDraft;
  readonly event: CalendarEvent;
  readonly timeZone: string;
}

export interface ToEventUpdateParams {
  readonly input: EventInput;
  readonly scope: EventScope;
}

export interface ResolveEarliestRepeatStartParams {
  readonly timeZone: string;
  readonly today: IsoDate;
}

export interface CalendarPeriod {
  // The first day of the period.
  readonly anchor: IsoDate;
  readonly kind: CalendarPeriodKind;
}

export interface ShiftCalendarPeriodParams {
  readonly direction: PeriodDirection;
  readonly period: CalendarPeriod;
}

// What the calendar URL selects.
export interface CalendarSelection {
  // The day the URL names, kept so switching between week and month returns to it.
  readonly date: IsoDate;
  readonly period: CalendarPeriod;
  readonly tags: readonly string[];
}

export interface ReadCalendarSelectionParams {
  readonly dateParam: string | null;
  readonly firstDayOfWeek: Weekday;
  readonly kind: CalendarPeriodKind;
  readonly tagsParam: string | null;
  readonly today: IsoDate;
}

export interface CalendarPathParams {
  readonly date: IsoDate;
  readonly kind: CalendarPeriodKind;
  readonly tags: readonly string[];
}

export interface SavedEventPathParams {
  readonly returnTo: string | null;
  readonly startsAt: string;
  readonly timeZone: string;
}

export interface NewEventDefaultsParams {
  readonly firstDayOfWeek: Weekday;
  readonly returnTo: string | null;
  readonly today: IsoDate;
}

export interface EventListQueryParams {
  readonly period: CalendarPeriod;
  readonly tags: readonly string[];
  readonly timeZone: string;
}

export interface FormatPeriodTitleParams {
  readonly locale: string;
  readonly period: CalendarPeriod;
}

export interface EventDay {
  readonly date: IsoDate;
  readonly events: readonly CalendarEvent[];
  readonly label: string;
}

export interface GroupEventsByDayParams {
  readonly days: readonly IsoDate[];
  readonly events: readonly CalendarEvent[];
  readonly locale: string;
  readonly timeZone: string;
}

export interface FormatEventTimeParams {
  readonly endsAt: string;
  readonly locale: string;
  readonly startsAt: string;
  readonly timeZone: string;
}
