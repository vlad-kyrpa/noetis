import { Alert, Button, ButtonVariant, Inline, Justify, Space, Stack, Tone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { EditViewForm } from '../components/EditViewForm/EditViewForm';
import { ViewFormPanel } from '../components/ViewFormPanel/ViewFormPanel';
import { ViewEditStateKind } from '../types';
import type { EditViewPageProps, ViewEditState } from '../types';
import { resolveViewEditState } from '../view-lookup';

const HEADING = 'Edit view';

interface ViewEditNoticeContent {
  readonly message: string;
  readonly tone: Tone;
}

// What stands in for the form until there is a view to edit.
const VIEW_EDIT_STATE_TO_NOTICE: Readonly<
  Record<Exclude<ViewEditStateKind, ViewEditStateKind.Ready>, ViewEditNoticeContent>
> = {
  [ViewEditStateKind.Failed]: { message: 'Could not load your views.', tone: Tone.Danger },
  [ViewEditStateKind.Loading]: { message: 'Loading view…', tone: Tone.Info },
  [ViewEditStateKind.Missing]: { message: 'View not found', tone: Tone.Warning },
};

interface ViewEditNoticeProps {
  readonly editState: Exclude<ViewEditState, { readonly kind: ViewEditStateKind.Ready }>;
  readonly onCancel: () => void;
  readonly onRetry: () => void;
}

// The loading, failure, or not-found message, always with a way back.
function ViewEditNotice({ editState, onCancel, onRetry }: ViewEditNoticeProps): ReactElement {
  const { message, tone } = VIEW_EDIT_STATE_TO_NOTICE[editState.kind];
  const isRetryable = editState.kind === ViewEditStateKind.Failed;

  return (
    <Stack>
      <Alert tone={tone}>{message}</Alert>
      <Inline gap={Space.S3} justify={Justify.End}>
        <Button onClick={onCancel} variant={ButtonVariant.Secondary}>
          Cancel
        </Button>
        {isRetryable && <Button onClick={onRetry}>Retry</Button>}
      </Inline>
    </Stack>
  );
}

// Area-agnostic "edit view" page. The form mounts only once the view is loaded, keyed by its id,
// so it starts from that view and never carries input over to another one.
export function EditViewPage({
  isBuiltInView,
  onCancel,
  onRetry,
  onSaved,
  viewId,
  views,
}: EditViewPageProps): ReactElement {
  const editState = resolveViewEditState({ isBuiltInView, viewId, views });
  const isViewReady = editState.kind === ViewEditStateKind.Ready;

  return (
    <ViewFormPanel heading={HEADING}>
      {isViewReady ? (
        <EditViewForm
          key={editState.view.id}
          onCancel={onCancel}
          onSaved={onSaved}
          view={editState.view}
        />
      ) : (
        <ViewEditNotice editState={editState} onCancel={onCancel} onRetry={onRetry} />
      )}
    </ViewFormPanel>
  );
}
