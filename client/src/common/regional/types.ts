import type { ReactNode } from 'react';

declare const isoDateBrand: unique symbol;

// A real calendar day as `YYYY-MM-DD`. Only the iso-date helpers create it, so holding one means
// the string was validated; ISO dates also compare correctly as plain strings.
export type IsoDate = string & { readonly [isoDateBrand]: true };

// Inclusive on both ends, matching the backend's `dueFrom` / `dueUntil`.
export interface DateRange {
  readonly from: IsoDate;
  readonly until: IsoDate;
}

// ISO numbering, the same values as `Intl.Locale` week info `firstDay`.
export enum Weekday {
  Monday = 1,
  Tuesday,
  Wednesday,
  Thursday,
  Friday,
  Saturday,
  Sunday,
}

// How dates are shown and where weeks start; browser defaults today, user settings later.
export interface RegionalSettings {
  readonly firstDayOfWeek: Weekday;
  readonly locale: string;
  readonly timeZone: string;
}

// The raw browser readings `resolveRegionalSettings` turns into settings.
export interface RegionalEnvironment {
  readonly language: string;
  readonly resolvedTimeZone: string;
  readonly weekInfoFirstDay: number | undefined;
}

// The one impure seam for "now": the calendar date in the regional time zone.
export interface Clock {
  readonly today: () => IsoDate;
}

export interface RegionalContextValue {
  readonly clock: Clock;
  readonly settings: RegionalSettings;
}

export interface RegionalProviderProps extends RegionalContextValue {
  readonly children: ReactNode;
}

export interface AddDaysParams {
  readonly date: IsoDate;
  readonly days: number;
}

export interface FormatIsoDateParams {
  // A `YYYY-MM-DD` string as sent over the wire; not trusted to be valid.
  readonly date: string;
  readonly locale: string;
}

export interface FormatTimestampParams {
  readonly locale: string;
  readonly timeZone: string;
  // An ISO 8601 instant, e.g. `createdAt`.
  readonly timestamp: string;
}

export interface StartOfWeekParams {
  readonly date: IsoDate;
  readonly firstDayOfWeek: Weekday;
}

// Values are the signed count of one step, so ◀ / ▶ multiply them by the period length.
export enum PeriodDirection {
  Previous = -1,
  Next = 1,
}

export interface AddMonthsParams {
  // Any day; only its year and month are used.
  readonly date: IsoDate;
  readonly months: number;
}

export interface FirstDayOfMonthParams {
  // Zero-based; values outside 0-11 roll over into neighbouring years.
  readonly monthIndex: number;
  readonly year: number;
}

export interface AddYearsParams {
  // Any day; only its year and month are used.
  readonly date: IsoDate;
  readonly years: number;
}

// Wording and arithmetic of one period kind, so headers and steps are looked up by key.
export interface CalendarPeriodDefinition {
  readonly nextLabel: string;
  readonly previousLabel: string;
  // The first day of the period containing `date`.
  readonly snap: (params: SnapPeriodParams) => IsoDate;
  // The first day of the period `steps` periods after the one starting at `anchor`.
  readonly step: (params: StepPeriodParams) => IsoDate;
  readonly titleFormat: Intl.DateTimeFormatOptions;
}

// A day whose period is wanted.
export interface SnapPeriodParams {
  readonly date: IsoDate;
  readonly firstDayOfWeek: Weekday;
}

// A period and how far to move from it.
export interface StepPeriodParams {
  readonly anchor: IsoDate;
  readonly steps: number;
}

export interface ZonedInstantParams {
  readonly date: IsoDate;
  readonly timeZone: string;
}

// A wall-clock reading, the values of a date and a time input.
export interface LocalDateTime {
  readonly date: IsoDate;
  readonly time: string;
}

// A local date and time to turn into an instant.
export interface ResolveZonedInstantParams extends ZonedInstantParams {
  readonly time: string;
}

// An instant to show in a time zone.
export interface ReadZonedDateTimeParams {
  readonly instant: Date;
  readonly timeZone: string;
}
