import type { Database } from '../Database';
import type { ListCursor, ListPage } from '../common/types';
import type { Result } from '../common/utils/result';

/** Represents a signed money record: negative amounts are spent, positive ones are gained. */
export interface ExpenseRecord {
  readonly id: string;
  readonly userId: string;
  /** Minor currency units (e.g. cents), so sums never meet floating-point rounding. */
  readonly amount: number;
  readonly description: string | null;
  readonly tags: readonly string[];
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Defines the write model required to create or replace an expense record. */
export interface ExpenseInput {
  readonly amount: number;
  readonly description: string | null;
  readonly tags: readonly string[];
}

/** Defines the documented Expenses query filters; every filter present combines with AND. */
export interface ExpenseFilters {
  /** Inclusive lower bound of `createdAt`. */
  readonly from?: Date;
  /** Inclusive upper bound of `createdAt`. */
  readonly to?: Date;
  /** Records carrying every one of these lower-cased labels (query: comma-joined). */
  readonly tags?: readonly string[];
  /** Records carrying every tag of this owned expense view; an unknown view matches nothing. */
  readonly viewId?: string;
  /** Case-insensitive substring of the description, used by search. */
  readonly text?: string;
}

/** Totals of the records matching one filter set, all in minor units. */
export interface ExpenseSummary {
  /** Sum of all amounts: gained minus spent. */
  readonly balance: number;
  readonly count: number;
  /** Sum of the positive amounts. */
  readonly gained: number;
  /** Sum of the negative amounts, reported as a positive number. */
  readonly spent: number;
}

/** Defines one list request: the filters plus the position to continue after. */
export interface ExpenseListQuery extends ExpenseFilters {
  /** Absent for the first page. */
  readonly cursor?: ListCursor;
}

/** Defines the storage-agnostic behavior exposed by the Expenses module. */
export interface ExpensesService {
  create(input: ExpenseInput): Promise<ExpenseRecord>;
  update(params: {
    readonly id: string;
    readonly input: ExpenseInput;
  }): Promise<Result<ExpenseRecord>>;
  remove(ids: readonly string[]): Promise<void>;
  get(ids: readonly string[]): Promise<readonly ExpenseRecord[]>;
  find(query: ExpenseListQuery): Promise<ListPage<ExpenseRecord>>;
  summarize(filters: ExpenseFilters): Promise<ExpenseSummary>;
}

/** Names the stored records to complete; at most 100, the D1 limit of bound parameters. */
export interface AttachExpenseTagsParams<TRow> {
  readonly database: Database;
  readonly rows: readonly TRow[];
}
