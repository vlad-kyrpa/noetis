import type { Dispatch, SetStateAction } from 'react';
import type { HttpValidationIssues } from '../../common/api/types';
import type { BackendResult } from '../../common/backend-client/types';
import type { LoadState } from '../../common/load-state/types';
import type { Result } from '../../common/result/types';

// Wire values match the backend `ViewType`; every area that saves views owns one member.
export enum ViewType {
  Task = 'task',
  Note = 'note',
  Expense = 'expense',
}

export type ViewId = string;

// A saved view: a titled set of tags that filters one record collection.
export interface View {
  readonly id: ViewId;
  readonly tags: readonly string[];
  readonly title: string;
  readonly type: ViewType;
}

// The write model of `POST /views`; tags are already lower-cased and deduped.
export interface ViewInput {
  readonly tags: readonly string[];
  readonly title: string;
  readonly type: ViewType;
}

// Per-type wording, so the create form never branches on the type.
export interface ViewTypeDefinition {
  readonly label: string;
  readonly titlePlaceholder: string;
}

export interface ListViewsParams {
  readonly type: ViewType;
}

export enum SaveViewFailureKind {
  DuplicateTitle,
  Invalid,
  Missing,
  Network,
  Unknown,
}

export type SaveViewFailure =
  | { readonly kind: SaveViewFailureKind.DuplicateTitle }
  | { readonly issues: HttpValidationIssues; readonly kind: SaveViewFailureKind.Invalid }
  | { readonly kind: SaveViewFailureKind.Missing }
  | { readonly kind: SaveViewFailureKind.Network }
  | { readonly kind: SaveViewFailureKind.Unknown; readonly message: string };

export enum DeleteViewFailureKind {
  Invalid,
  Network,
  Unknown,
}

export type DeleteViewFailure =
  | { readonly issues: HttpValidationIssues; readonly kind: DeleteViewFailureKind.Invalid }
  | { readonly kind: DeleteViewFailureKind.Network }
  | { readonly kind: DeleteViewFailureKind.Unknown; readonly message: string };

export interface UpdateViewParams {
  readonly id: ViewId;
  readonly input: ViewInput;
}

export interface RemoveViewsInput {
  readonly ids: readonly ViewId[];
}

export interface ViewsClient {
  create: (input: ViewInput) => Promise<Result<View, SaveViewFailure>>;
  list: (params: ListViewsParams) => BackendResult<readonly View[]>;
  remove: (ids: readonly ViewId[]) => Promise<Result<readonly ViewId[], DeleteViewFailure>>;
  update: (params: UpdateViewParams) => Promise<Result<View, SaveViewFailure>>;
}

export interface CreateViewPageProps {
  readonly onCancel: () => void;
  readonly onCreated: (view: View) => void;
  // Non-empty; one type is fixed, several show a type picker.
  readonly types: readonly ViewType[];
}

export interface UseViewFormParams {
  readonly initialValues: ViewFormValues;
  readonly onSaved: (view: View) => void;
  readonly saveView: (input: ViewInput) => Promise<Result<View, SaveViewFailure>>;
  readonly types: readonly ViewType[];
}

export enum ViewFormState {
  Ready,
  Submitting,
}

// What the form shows after a failed submit: per-field issues and an optional form message.
export interface ViewFormFeedback {
  readonly issues: HttpValidationIssues;
  readonly message: string | null;
}

export interface ViewFormValues {
  readonly tagsText: string;
  readonly title: string;
  readonly type: ViewType;
}

export interface ViewFormModel {
  readonly feedback: ViewFormFeedback;
  readonly setTagsText: (tagsText: string) => void;
  readonly setTitle: (title: string) => void;
  readonly setType: (type: ViewType) => void;
  readonly state: ViewFormState;
  readonly submit: () => Promise<void>;
  // Tags as they will be saved, shown as chips while typing.
  readonly tags: readonly string[];
  readonly types: readonly ViewType[];
  readonly values: ViewFormValues;
}

// One area's saved views as last loaded; `views` keeps the previous list while reloading.
export interface SavedViewsSnapshot {
  readonly state: LoadState;
  readonly views: readonly View[];
}

export interface SavedViewsState extends SavedViewsSnapshot {
  readonly reload: () => void;
}

// A view every area lists before the saved ones (e.g. Day, All notes); it has nothing to edit.
export interface BuiltInViewLink {
  readonly id: ViewId;
  readonly label: string;
}

export interface FindViewParams {
  readonly viewId: ViewId;
  readonly views: SavedViewsSnapshot;
}

export interface ResolveViewEditStateParams extends FindViewParams {
  readonly isBuiltInView: boolean;
}

export enum ViewEditStateKind {
  Failed,
  Loading,
  Missing,
  Ready,
}

export type ViewEditState =
  | { readonly kind: ViewEditStateKind.Failed }
  | { readonly kind: ViewEditStateKind.Loading }
  | { readonly kind: ViewEditStateKind.Missing }
  | { readonly kind: ViewEditStateKind.Ready; readonly view: View };

export interface EditViewPageProps extends ResolveViewEditStateParams {
  readonly onCancel: () => void;
  readonly onRetry: () => void;
  readonly onSaved: (view: View) => void;
}

export enum ViewDeletionPhase {
  Idle,
  Confirming,
  Deleting,
}

export interface ViewDeletionState {
  readonly failureMessage: string | null;
  readonly phase: ViewDeletionPhase;
  readonly viewId: ViewId;
}

export interface ViewDeletionModel {
  readonly deletion: ViewDeletionState;
  readonly setDeletion: Dispatch<SetStateAction<ViewDeletionState>>;
}

export interface ResolveViewDeletionParams {
  readonly deletion: ViewDeletionState;
  readonly viewId: ViewId;
}

export interface UseViewActionsParams extends FindViewParams {
  readonly areaRootPath: string;
  readonly editPath: string;
  readonly reloadViews: () => void;
}

export interface ViewActionsProps {
  readonly isViewAvailable: boolean;
  readonly isDeleting: boolean;
  readonly onDelete: () => void;
  readonly onEdit: () => void;
}

export interface DeleteViewConfirmationProps {
  readonly failureMessage: string | null;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly viewTitle: string;
}

export interface ViewActionsModel {
  readonly confirmation: DeleteViewConfirmationProps | null;
  readonly menu: ViewActionsProps;
}
