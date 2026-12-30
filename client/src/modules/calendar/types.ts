import type { HttpValidationIssues } from '../../common/api/types';
import type { BackendResult } from '../../common/backend-client/types';
import type { IsoDate, PeriodDirection, Weekday } from '../../common/regional/types';

/** Identifies one day of an event; a series change may replace it. */
export type EventId = string;

/** How often a repeating event comes back. */
export enum EventFrequency {
  Daily = 'daily',
  Weekly = 'weekly',
  Monthly = 'monthly',
  Yearly = 'yearly',
}

/** Which part of a series a change applies to. */
export enum EventScope {
  One = 'one',
  ThisAndLater = 'thisAndLater',
}

/** The lengths of time the calendar lists. */
export enum CalendarPeriodKind {
  Week = 'week',
  Month = 'month',
}

/** The rule of a series; `until` is an exclusive instant and `null` never ends. */
export interface EventRepeat {
  readonly frequency: EventFrequency;
  readonly until: string | null;
}

/** The fields one day of an event owns; instants are ISO 8601 UTC strings. */
export interface EventDetailsInput {
  readonly description: string | null;
  readonly endsAt: string;
  readonly startsAt: string;
  readonly tags: readonly string[];
  readonly title: string;
}

/** A whole event as written, with the repeat rule of its series. */
export interface EventInput extends EventDetailsInput {
  readonly repeat: EventRepeat | null;
}

/** One day of an event as the backend returns it. */
export interface CalendarEvent extends EventInput {
  readonly createdAt: string;
  readonly id: EventId;
  readonly updatedAt: string;
  readonly userId: string;
}

/** A save and the days it applies to; one day cannot change the repeat rule. */
export type EventUpdate =
  | { readonly scope: EventScope.One; readonly event: EventDetailsInput }
  | { readonly scope: EventScope.ThisAndLater; readonly event: EventInput };

/** Where a save put the event; a series change replaces rows, so no id is given. */
export interface SavedEvent {
  readonly startsAt: string;
}

/** The event a delete removed. */
export interface RemovedEvent {
  readonly id: EventId;
}

/** The range and tags one list asks for. */
export interface EventListQuery {
  readonly from: string;
  readonly tags: readonly string[];
  readonly to: string;
}

/** A new event and the oldest start a series may have. */
export interface CreateEventParams {
  readonly earliestRepeatStart: Date;
  readonly input: EventInput;
}

/** A save of one event and the oldest start a series may have. */
export interface UpdateEventParams {
  readonly earliestRepeatStart: Date;
  readonly id: EventId;
  readonly update: EventUpdate;
}

/** A delete and the days it applies to. */
export interface RemoveEventParams {
  readonly id: EventId;
  readonly scope: EventScope;
}

/** The event endpoints. */
export interface EventsClient {
  readonly create: (params: CreateEventParams) => BackendResult<SavedEvent>;
  readonly get: (id: EventId) => BackendResult<CalendarEvent>;
  readonly list: (query: EventListQuery) => BackendResult<readonly CalendarEvent[]>;
  readonly remove: (params: RemoveEventParams) => BackendResult<RemovedEvent>;
  readonly update: (params: UpdateEventParams) => BackendResult<SavedEvent>;
}

/** Reads the labels the tag filter offers. */
export interface TagLabelsClient {
  readonly list: () => BackendResult<readonly string[]>;
}

/** What a save is checked against. */
export interface ValidateEventParams {
  readonly earliestRepeatStart: Date;
  readonly input: EventDetailsInput | EventInput;
}

/** Why a save or delete did not happen. */
export interface EventFormFeedback {
  readonly issues: HttpValidationIssues;
  readonly message: string | null;
}

/** The form's fields as typed, in the regional time zone; a blank last day never ends. */
export interface EventDraft {
  readonly description: string;
  readonly endDate: string;
  readonly endTime: string;
  readonly frequency: EventFrequency | null;
  readonly lastDay: string;
  readonly startDate: string;
  readonly startTime: string;
  readonly tagsText: string;
  readonly title: string;
}

/** The saved event a form starts from. */
export interface CreateEventDraftParams {
  readonly event: CalendarEvent;
  readonly timeZone: string;
}

/** What a new event form is prefilled with. */
export interface CreateNewEventDraftParams {
  readonly date: IsoDate;
  readonly tags: readonly string[];
}

/** A form to save; a saved event keeps the instants of its unchanged fields. */
export interface ToEventInputParams {
  readonly draft: EventDraft;
  readonly savedEvent: CalendarEvent | null;
  readonly timeZone: string;
}

/** A form next to the saved event it edits. */
export interface EventDraftComparisonParams {
  readonly draft: EventDraft;
  readonly event: CalendarEvent;
  readonly timeZone: string;
}

/** A typed event and the days it should apply to. */
export interface ToEventUpdateParams {
  readonly input: EventInput;
  readonly scope: EventScope;
}

/** The day and zone the oldest series start is counted from. */
export interface ResolveEarliestRepeatStartParams {
  readonly timeZone: string;
  readonly today: IsoDate;
}

/** One week or month, anchored on its first day. */
export interface CalendarPeriod {
  readonly anchor: IsoDate;
  readonly kind: CalendarPeriodKind;
}

/** A step from one period to a neighbour. */
export interface ShiftCalendarPeriodParams {
  readonly direction: PeriodDirection;
  readonly period: CalendarPeriod;
}

/** What the URL selects; `date` survives switching between week and month. */
export interface CalendarSelection {
  readonly date: IsoDate;
  readonly period: CalendarPeriod;
  readonly tags: readonly string[];
}

/** The selection with the moves that change it. */
export interface CalendarSelectionModel extends CalendarSelection {
  readonly showPeriodKind: (kind: CalendarPeriodKind) => void;
  readonly step: (direction: PeriodDirection) => void;
  readonly toggleTag: (label: string) => void;
}

/** The untrusted URL parameters and the regional defaults. */
export interface ReadCalendarSelectionParams {
  readonly dateParam: string | null;
  readonly firstDayOfWeek: Weekday;
  readonly kind: CalendarPeriodKind;
  readonly tagsParam: string | null;
  readonly today: IsoDate;
}

/** What a calendar list URL carries. */
export interface CalendarPathParams {
  readonly date: IsoDate;
  readonly kind: CalendarPeriodKind;
  readonly tags: readonly string[];
}

/** A finished save and the list it started from. */
export interface SavedEventPathParams {
  readonly returnTo: string | null;
  readonly startsAt: string;
  readonly timeZone: string;
}

/** The list + was pressed on. */
export interface NewEventDefaultsParams {
  readonly firstDayOfWeek: Weekday;
  readonly returnTo: string | null;
  readonly today: IsoDate;
}

/** A period and filter in a time zone. */
export interface EventListQueryParams {
  readonly period: CalendarPeriod;
  readonly tags: readonly string[];
  readonly timeZone: string;
}

/** A period to name in a locale. */
export interface FormatPeriodTitleParams {
  readonly locale: string;
  readonly period: CalendarPeriod;
}

/** One listed day and the events touching it. */
export interface EventDay {
  readonly date: IsoDate;
  readonly events: readonly CalendarEvent[];
  readonly label: string;
}

/** Events to spread over the listed days. */
export interface GroupEventsByDayParams {
  readonly days: readonly IsoDate[];
  readonly events: readonly CalendarEvent[];
  readonly locale: string;
  readonly timeZone: string;
}

/** An event block to show in a locale and time zone. */
export interface FormatEventTimeParams {
  readonly endsAt: string;
  readonly locale: string;
  readonly startsAt: string;
  readonly timeZone: string;
}

/** A form about to be saved. */
export interface PlanEventSaveParams extends EventDraftComparisonParams {
  readonly earliestRepeatStart: Date;
}

/** A checked save; only a series asks which days, even with one possible answer. */
export interface EventSavePlan {
  readonly input: EventInput;
  readonly isScopeAsked: boolean;
  readonly scopes: readonly EventScope[];
}

/** A tag to select or drop. */
export interface ToggleTagLabelParams {
  readonly label: string;
  readonly tags: readonly string[];
}

/** The known and the selected tags. */
export interface ListFilterTagsParams {
  readonly available: readonly string[];
  readonly selected: readonly string[];
}

/** How a new event form starts and where it goes. */
export interface UseCreateEventFormParams {
  readonly defaults: EventDraft;
  readonly onCreated: (saved: SavedEvent) => void;
}

/** The edited event and where a finished change leads. */
export interface UseEventEditorParams {
  readonly event: CalendarEvent;
  readonly onRemoved: () => void;
  readonly onSaved: (saved: SavedEvent) => void;
}

/** The question the editor is waiting on. */
export enum EventEditorPrompt {
  Save = 'save',
  Delete = 'delete',
}

/** The state the event fields render. */
export interface EventFormModel {
  readonly draft: EventDraft;
  readonly feedback: EventFormFeedback;
  readonly isBusy: boolean;
  readonly updateDraft: (changes: Partial<EventDraft>) => void;
}

/** The new event form. */
export interface CreateEventFormModel extends EventFormModel {
  readonly submit: () => Promise<void>;
}

/** The saved event form with its save and delete questions. */
export interface EventEditorModel extends EventFormModel {
  readonly cancelPrompt: () => void;
  readonly isDirty: boolean;
  readonly prompt: EventEditorPrompt | null;
  readonly remove: (scope: EventScope) => Promise<void>;
  readonly requestDelete: () => void;
  readonly requestSave: () => void;
  readonly save: (scope: EventScope) => Promise<void>;
  readonly saveScopes: readonly EventScope[];
}
