import type { ListPageParams, RecordPage } from '../../common/api/types';
import type { BackendResult } from '../../common/backend-client/types';
import type { LoadState } from '../../common/load-state/types';
import type { IsoDate, PeriodDirection, Weekday } from '../../common/regional/types';
import type { ActiveSearch } from '../../common/search/types';
import type { SavedViewsSnapshot, View, ViewId } from '../views/types';

export type ExpenseId = string;

// A money record as sent over JSON. `amount` is in minor units (cents): negative is spent,
// positive is gained. Timestamps stay ISO strings; `createdAt` is when the money moved.
export interface ExpenseRecord {
  readonly amount: number;
  readonly createdAt: string;
  readonly description: string | null;
  readonly id: ExpenseId;
  readonly tags: readonly string[];
  readonly updatedAt: string;
  readonly userId: string;
}

// The full write model accepted by create and update (update replaces the record).
export interface ExpenseInput {
  readonly amount: number;
  readonly description: string | null;
  readonly tags: readonly string[];
}

export interface UpdateExpenseParams {
  readonly id: ExpenseId;
  readonly input: ExpenseInput;
}

// Totals of one filter set, in minor units; `spent` is reported as a positive number.
export interface ExpenseSummary {
  readonly balance: number;
  readonly count: number;
  readonly gained: number;
  readonly spent: number;
}

// What a list or summary asks the backend for; every field present combines with AND.
export interface ExpenseListQuery {
  // Inclusive ISO instants bounding `createdAt`.
  readonly from?: string;
  // Lower-cased labels; the client sends them comma-joined.
  readonly tags?: readonly string[];
  // Matches the description.
  readonly text?: string;
  readonly to?: string;
  readonly viewId?: ViewId;
}

export interface MergeExpenseListQueriesParams {
  readonly search: ExpenseListQuery | null;
  readonly view: ExpenseListQuery;
}

export interface ExpensesClient {
  create: (input: ExpenseInput) => BackendResult<ExpenseRecord>;
  get: (id: ExpenseId) => BackendResult<ExpenseRecord>;
  list: (params: ListPageParams<ExpenseListQuery>) => BackendResult<RecordPage<ExpenseRecord>>;
  summarize: (query: ExpenseListQuery) => BackendResult<ExpenseSummary>;
  update: (params: UpdateExpenseParams) => BackendResult<ExpenseRecord>;
}

// Reserved route ids of the built-in views; also their URL segment under `/expenses/views`.
export enum ExpenseBuiltInViewId {
  Day = 'day',
  Week = 'week',
  Month = 'month',
  Year = 'year',
  All = 'all',
}

// The built-ins that cover a date range and step with ◀ / ▶; All covers every record.
export type ExpensePeriodViewId = Exclude<ExpenseBuiltInViewId, ExpenseBuiltInViewId.All>;

// How a built-in view is listed.
export interface ExpenseBuiltInViewDefinition {
  readonly label: string;
  readonly order: number;
}

// A built-in period: its kind and the regional first day it covers (Week snaps to the week
// start, Month to the 1st, Year to January 1st).
export interface ExpensePeriodSelection {
  readonly anchor: IsoDate;
  readonly kind: ExpensePeriodViewId;
}

export enum ExpenseSelectionKind {
  Period = 'period',
  All = 'all',
  Custom = 'custom',
}

export type ExpenseViewSelection =
  | { readonly kind: ExpenseSelectionKind.Period; readonly period: ExpensePeriodSelection }
  | { readonly kind: ExpenseSelectionKind.All }
  | { readonly kind: ExpenseSelectionKind.Custom; readonly viewId: ViewId };

// Wording and arithmetic of one period kind, so headers and steps are looked up by key.
export interface ExpensePeriodDefinition {
  readonly nextLabel: string;
  readonly previousLabel: string;
  // The first day of the period containing `date`.
  readonly snap: (params: SnapPeriodParams) => IsoDate;
  // The first day of the period `steps` periods after the one starting at `anchor`.
  readonly step: (params: StepPeriodParams) => IsoDate;
  readonly titleFormat: Intl.DateTimeFormatOptions;
}

export interface SnapPeriodParams {
  readonly date: IsoDate;
  readonly firstDayOfWeek: Weekday;
}

export interface StepPeriodParams {
  readonly anchor: IsoDate;
  readonly steps: number;
}

export interface ResolveExpenseSelectionParams {
  readonly dateParam: string | null;
  readonly firstDayOfWeek: Weekday;
  readonly today: IsoDate;
  readonly viewId: string;
}

export interface ShiftExpensePeriodParams {
  readonly direction: PeriodDirection;
  readonly period: ExpensePeriodSelection;
}

export interface ExpensePeriodQueryParams {
  readonly period: ExpensePeriodSelection;
  readonly timeZone: string;
}

export interface SelectionExpenseListQueryParams {
  readonly selection: ExpenseViewSelection;
  readonly timeZone: string;
}

export interface FormatExpensePeriodTitleParams {
  readonly locale: string;
  readonly period: ExpensePeriodSelection;
}

export interface ExpenseViewSelectionState {
  readonly selection: ExpenseViewSelection;
  readonly step: (direction: PeriodDirection) => void;
  readonly viewId: string;
}

// Shared by the expenses shell with its panels through the router outlet.
export interface ExpensesOutletContext {
  readonly activeSearch: ActiveSearch | null;
  readonly clearSearch: () => void;
  // Refreshes the balance in the page header after a record was created or changed.
  readonly reloadBalance: () => void;
  readonly reloadViews: () => void;
  readonly views: SavedViewsSnapshot;
}

// What a new record starts with, taken from the view it was created from.
export interface ExpenseDraftDefaults {
  readonly tags: readonly string[];
}

export interface ResolveExpenseDraftDefaultsParams {
  readonly returnTo: string | null;
  readonly views: readonly View[];
}

// Whether a record takes money out or brings it in; the amount field itself is unsigned.
export enum ExpenseDirection {
  Spent = 'spent',
  Gained = 'gained',
}

// Raw form values; `amountText` is what the user typed, e.g. `12.50`.
export interface ExpenseDraft {
  readonly amountText: string;
  readonly description: string;
  readonly direction: ExpenseDirection;
  readonly tagsText: string;
}

export interface CreateExpenseDraftParams {
  readonly defaults: ExpenseDraftDefaults;
}

export interface ExpenseDraftParams {
  readonly draft: ExpenseDraft;
  readonly expense: ExpenseRecord;
}

export interface ToExpenseInputParams {
  readonly draft: ExpenseDraft;
}

// What a form shows after a failed submit: per-field issues and an optional form message.
export interface ExpenseFormFeedback {
  readonly issues: Readonly<Record<string, string>>;
  readonly message: string | null;
}

export enum ExpenseFormState {
  Ready,
  Submitting,
}

// Shared shape of the create and edit form models, so one set of fields renders both.
export interface ExpenseFormModel {
  readonly draft: ExpenseDraft;
  readonly feedback: ExpenseFormFeedback;
  readonly state: ExpenseFormState;
  readonly submit: () => Promise<void>;
  // Tags as they will be saved, shown as chips while typing.
  readonly tags: readonly string[];
  readonly updateDraft: (changes: Partial<ExpenseDraft>) => void;
}

export interface ExpenseEditFormModel extends ExpenseFormModel {
  // True when any field differs from the saved record; only then is saving offered.
  readonly isDirty: boolean;
}

export interface UseCreateExpenseFormParams {
  readonly defaults: ExpenseDraftDefaults;
  readonly onCreated: (expense: ExpenseRecord) => void;
}

export interface UseExpenseEditFormParams {
  readonly expense: ExpenseRecord;
  readonly onSaved: (expense: ExpenseRecord) => void;
}

export interface ExpenseDetailsState {
  // True once the backend answered 404: the record is gone or belongs to someone else.
  readonly isMissing: boolean;
  readonly reload: () => void;
  // Shows a record the caller already has (e.g. the response of a save) without refetching.
  readonly replaceExpense: (expense: ExpenseRecord) => void;
  readonly state: LoadState;
  readonly expense: ExpenseRecord | null;
}

export interface FormatMoneyParams {
  // Minor units, e.g. -1250 for "−12.50".
  readonly amount: number;
  readonly locale: string;
}

// Why an amount field cannot be saved; mapped to wording by the form.
export enum AmountIssue {
  Missing = 'missing',
  Invalid = 'invalid',
  Zero = 'zero',
  TooLarge = 'tooLarge',
}
