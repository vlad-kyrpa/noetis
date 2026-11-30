import type { BackendResult } from '../../common/backend-client/types';
import type { LoadState } from '../../common/load-state/types';
import type { ActiveSearch } from '../../common/search/types';
import type { SavedViewsSnapshot, View, ViewId } from '../views/types';

export type NoteId = string;

// A note as `GET /notes` lists it: everything except the body, which only the details load.
// Timestamps stay ISO strings as sent over JSON.
export interface NoteSummary {
  readonly createdAt: string;
  readonly id: NoteId;
  readonly linkedNoteIds: readonly NoteId[];
  readonly linkedTaskIds: readonly string[];
  readonly tags: readonly string[];
  readonly title: string;
  readonly updatedAt: string;
  readonly userId: string;
}

export interface Note extends NoteSummary {
  readonly body: string;
}

// The full write model accepted by create and update (update replaces the note).
export interface NoteInput {
  readonly body: string;
  readonly linkedNoteIds: readonly NoteId[];
  readonly linkedTaskIds: readonly string[];
  readonly tags: readonly string[];
  readonly title: string;
}

// What a note list asks the backend for; every field present combines with AND.
export interface NoteListQuery {
  // Lower-cased labels; the notes client sends them comma-joined.
  readonly tags?: readonly string[];
  // Matches the title or the body.
  readonly text?: string;
  readonly viewId?: ViewId;
}

export interface MergeNoteListQueriesParams {
  readonly search: NoteListQuery | null;
  readonly view: NoteListQuery;
}

// Reserved route id of the hardcoded view; also its URL segment under `/notes/views`.
export enum NoteBuiltInViewId {
  All = 'all',
}

// Shared by the notes shell with its panels through the router outlet.
export interface NotesOutletContext {
  readonly activeSearch: ActiveSearch | null;
  readonly clearSearch: () => void;
  readonly reloadViews: () => void;
  readonly views: SavedViewsSnapshot;
}

// What a new note starts with, taken from the view it was created from.
export interface NoteDraftDefaults {
  readonly tags: readonly string[];
}

export interface ResolveNoteDraftDefaultsParams {
  readonly returnTo: string | null;
  readonly views: readonly View[];
}

export interface CreateNoteDraftParams {
  readonly defaults: NoteDraftDefaults;
}

export interface UpdateNoteParams {
  readonly id: NoteId;
  readonly input: NoteInput;
}

export interface NotesClient {
  create: (input: NoteInput) => BackendResult<Note>;
  get: (id: NoteId) => BackendResult<Note>;
  list: (query: NoteListQuery) => BackendResult<readonly NoteSummary[]>;
  update: (params: UpdateNoteParams) => BackendResult<Note>;
}

export interface NoteListState {
  readonly notes: readonly NoteSummary[];
  readonly reload: () => void;
  readonly state: LoadState;
}

export interface UseNoteListParams {
  // `null` means nothing to fetch yet; the list stays `Idle`.
  readonly query: NoteListQuery | null;
  readonly submission: number;
}

export interface NoteDetailsState {
  // True once the backend answered 404: the note is gone or belongs to someone else.
  readonly isMissing: boolean;
  readonly reload: () => void;
  // Shows a note the caller already has (e.g. the response of a save) without refetching.
  readonly replaceNote: (note: Note) => void;
  readonly state: LoadState;
  readonly note: Note | null;
}

// What a form shows after a failed submit: per-field issues and an optional form message.
export interface NoteFormFeedback {
  readonly issues: Readonly<Record<string, string>>;
  readonly message: string | null;
}

// Raw input values of the create and edit forms, normalized only when compared or saved.
export interface NoteDraft {
  readonly body: string;
  readonly tagsText: string;
  readonly title: string;
}

export interface NoteDraftParams {
  readonly draft: NoteDraft;
  readonly note: Note;
}

export interface CreateNoteInputParams {
  readonly draft: NoteDraft;
}

export enum NoteFormState {
  Ready,
  Submitting,
}

// Shared shape of the create and edit form models, so one set of fields renders both.
export interface NoteFormModel {
  readonly draft: NoteDraft;
  readonly feedback: NoteFormFeedback;
  readonly state: NoteFormState;
  readonly submit: () => Promise<void>;
  // Tags as they will be saved, shown as chips while typing.
  readonly tags: readonly string[];
  readonly updateDraft: (changes: Partial<NoteDraft>) => void;
}

export interface NoteEditFormModel extends NoteFormModel {
  // True when any field differs from the saved note; only then is saving offered.
  readonly isDirty: boolean;
}

export interface UseCreateNoteFormParams {
  readonly defaults: NoteDraftDefaults;
  readonly onCreated: (note: Note) => void;
}

export interface UseNoteEditFormParams {
  readonly note: Note;
  readonly onSaved: (note: Note) => void;
}
