import type { Database } from '../Database';
import type { ListCursor, ListPage } from '../common/types';
/** Represents a fully hydrated note returned from the Notes module. */
export interface Note {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly body: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly tags: readonly string[];
  readonly linkedTaskIds: readonly string[];
  readonly linkedNoteIds: readonly string[];
}

/** Represents a lightweight note returned by collection queries without its full content. */
export interface NoteSummary {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly tags: readonly string[];
  readonly linkedTaskIds: readonly string[];
  readonly linkedNoteIds: readonly string[];
}

/** Defines the write model required to create or replace a note. */
export interface NoteInput {
  readonly title: string;
  readonly body: string;
  readonly tags: readonly string[];
  readonly linkedTaskIds: readonly string[];
  readonly linkedNoteIds: readonly string[];
}

/** Defines the documented Notes query filters; every filter present combines with AND. */
export interface NoteFilters {
  /** Case-insensitive substring of the title. */
  readonly title?: string;
  /** Case-insensitive substring of the body. */
  readonly body?: string;
  /** Case-insensitive substring of the title or the body, used by search. */
  readonly text?: string;
  /** One full lower-cased tag label. */
  readonly tag?: string;
  /** Notes carrying every one of these lower-cased labels (query: comma-joined). */
  readonly tags?: readonly string[];
  /** Notes carrying every tag of this owned note view; an unknown view matches nothing. */
  readonly viewId?: string;
}

/** Defines one list request: the filters plus the position to continue after. */
export interface NoteListQuery extends NoteFilters {
  /** Absent for the first page. */
  readonly cursor?: ListCursor;
}

/** Defines the storage-agnostic behavior exposed by the Notes module. */
export interface NotesService {
  create(input: NoteInput): Promise<Note>;
  update(params: { readonly id: string; readonly input: NoteInput }): Promise<Result<Note>>;
  remove(ids: readonly string[]): Promise<void>;
  get(ids: readonly string[]): Promise<readonly Note[]>;
  find(query: NoteListQuery): Promise<ListPage<NoteSummary>>;
}
import type { Result } from '../common/utils/result';

/** Names the stored notes to complete; at most 100, the D1 limit of bound parameters. */
export interface AttachNoteRelationsParams<TRow> {
  readonly database: Database;
  readonly rows: readonly TRow[];
}
