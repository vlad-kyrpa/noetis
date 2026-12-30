import { Button, ButtonVariant, Inline, Justify, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import { RecordTimestamps } from '../../../../common/components/RecordTimestamps/RecordTimestamps';
import { useEventEditor } from '../../hooks/useEventEditor';
import { EventEditorPrompt, EventScope } from '../../types';
import { listDeleteScopes } from '../../views/event-draft';
import { ChoiceConfirmation } from '../ChoiceConfirmation/ChoiceConfirmation';
import { EventForm } from '../EventForm/EventForm';
import type { EventEditorProps } from './types';

const SAVE_QUESTION = 'Which events should change?';
const DELETE_SERIES_QUESTION = 'Which events should be deleted?';
const DELETE_EVENT_QUESTION = 'Delete this event?';
const DELETE_EVENT_LABEL = 'Delete';

const SCOPE_TO_LABEL: Readonly<Record<EventScope, string>> = {
  [EventScope.One]: 'Only this day',
  [EventScope.ThisAndLater]: 'This and later',
};

/**
 * A saved event as an always-editable form. Save stays disabled until something differs; a
 * series asks which days a save or delete applies to.
 */
export function EventEditor({ event, onRemoved, onSaved }: EventEditorProps): ReactElement {
  const editor = useEventEditor({ event, onRemoved, onSaved });
  const { cancelPrompt, isBusy, isDirty, prompt, remove, requestDelete, save } = editor;
  const isSeries = event.repeat !== null;
  const isAskingSave = prompt === EventEditorPrompt.Save;
  const isAskingDelete = prompt === EventEditorPrompt.Delete;
  const isSaveDisabled = isBusy || !isDirty;
  const saveLabel = isBusy ? 'Working…' : 'Save';
  const deleteQuestion = isSeries ? DELETE_SERIES_QUESTION : DELETE_EVENT_QUESTION;
  const saveChoices = editor.saveScopes.map((scope) => ({
    label: SCOPE_TO_LABEL[scope],
    onChoose: (): void => void save(scope),
  }));
  const deleteChoices = listDeleteScopes(event).map((scope) => ({
    label: isSeries ? SCOPE_TO_LABEL[scope] : DELETE_EVENT_LABEL,
    onChoose: (): void => void remove(scope),
  }));

  // An unchanged form has nothing to save, also when Enter submits it.
  const submitChanges = (): void => {
    if (isDirty) {
      editor.requestSave();
    }
  };

  const actions = (
    <Stack gap={Space.S3}>
      {isAskingSave && (
        <ChoiceConfirmation
          choices={saveChoices}
          isBusy={isBusy}
          onCancel={cancelPrompt}
          question={SAVE_QUESTION}
          variant={ButtonVariant.Primary}
        />
      )}
      {isAskingDelete && (
        <ChoiceConfirmation
          choices={deleteChoices}
          isBusy={isBusy}
          onCancel={cancelPrompt}
          question={deleteQuestion}
          variant={ButtonVariant.Danger}
        />
      )}
      {prompt === null && (
        <Inline gap={Space.S3} justify={Justify.Between}>
          <Button disabled={isBusy} onClick={requestDelete} variant={ButtonVariant.Danger}>
            Delete
          </Button>
          <Button disabled={isSaveDisabled} type="submit">
            {saveLabel}
          </Button>
        </Inline>
      )}
    </Stack>
  );

  return (
    <Stack gap={Space.S6} p={Space.S4}>
      <EventForm actions={actions} form={editor} onSubmit={submitChanges} />
      <RecordTimestamps createdAt={event.createdAt} updatedAt={event.updatedAt} />
    </Stack>
  );
}
