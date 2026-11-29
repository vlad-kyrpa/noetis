import {
  Alert,
  Button,
  ButtonVariant,
  Field,
  FontWeight,
  Grid,
  Inline,
  Input,
  Size,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
  Textarea,
  Tone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { formatTimestamp } from '../../../../common/regional/format-date';
import { useRegional } from '../../../../common/regional/useRegional';
import { useTaskEditForm } from '../../hooks/useTaskEditForm';
import { TaskEditFormState, TaskStatus } from '../../types';
import { PanelHeader } from '../PanelHeader/PanelHeader';
import { TaskStatusMarker } from '../TaskStatusMarker/TaskStatusMarker';
import type { TaskEditorProps, TaskEditorSaveButtonProps, TaskTimestampsProps } from './types';
import './TaskEditor.css';

const TASK_STATUSES: readonly TaskStatus[] = Object.values(TaskStatus);
const TITLE_FIELD_ID = 'task-editor-title';
const TITLE_ISSUE_ID = 'task-editor-title-issue';
const DESCRIPTION_FIELD_ID = 'task-editor-description';
const STATUS_LABEL_ID = 'task-editor-status-label';
const TAGS_FIELD_ID = 'task-editor-tags';
const DUE_FIELD_ID = 'task-editor-due';
const META_MIN_COLUMN_WIDTH = 'var(--task-editor-meta-min-width)';

// Read-only created/updated times in the regional time zone.
function TaskTimestamps({ task }: TaskTimestampsProps): ReactElement {
  const { settings } = useRegional();
  const { locale, timeZone } = settings;

  return (
    <Inline as="dl" gap={Space.S4}>
      <Inline gap={Space.S2}>
        <Text as="dt" size={TextSize.Sm} tone={TextTone.Muted}>
          Created
        </Text>
        <Text as="dd" size={TextSize.Sm} tone={TextTone.Muted}>
          <time dateTime={task.createdAt}>
            {formatTimestamp({ locale, timeZone, timestamp: task.createdAt })}
          </time>
        </Text>
      </Inline>
      <Inline gap={Space.S2}>
        <Text as="dt" size={TextSize.Sm} tone={TextTone.Muted}>
          Updated
        </Text>
        <Text as="dd" size={TextSize.Sm} tone={TextTone.Muted}>
          <time dateTime={task.updatedAt}>
            {formatTimestamp({ locale, timeZone, timestamp: task.updatedAt })}
          </time>
        </Text>
      </Inline>
    </Inline>
  );
}

// Save, shown next to the title only once something differs from the saved task.
function TaskEditorSaveButton({
  isDirty,
  isSaving,
}: TaskEditorSaveButtonProps): ReactElement | null {
  const saveLabel = isSaving ? 'Saving…' : 'Save';

  return isDirty ? (
    <Button disabled={isSaving} type="submit">
      {saveLabel}
    </Button>
  ) : null;
}

// The task as an always-editable page. The top line (back · title · save) stays pinned
// while scrolling a long description; Enter in a single-line field saves too.
export function TaskEditor({ backTo, onSaved, task }: TaskEditorProps): ReactElement {
  const { draft, feedback, isDirty, save, state, tags, updateDraft } = useTaskEditForm({
    onSaved,
    task,
  });
  const isSaving = state === TaskEditFormState.Saving;
  const { dueTo: dueIssue, tags: tagsIssue, title: titleIssue } = feedback.issues;
  const hasTitleIssue = titleIssue !== undefined;

  // Keeps the browser from navigating; an unchanged form has nothing to save.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (isDirty && !isSaving) {
      void save();
    }
  };

  const titleField = (
    <Stack className="task-editor-title" gap={Space.S1}>
      <Input
        aria-describedby={hasTitleIssue ? TITLE_ISSUE_ID : undefined}
        aria-label="Title"
        className="task-editor-title-input"
        disabled={isSaving}
        id={TITLE_FIELD_ID}
        invalid={hasTitleIssue}
        onChange={(event) => updateDraft({ title: event.target.value })}
        placeholder="Task title"
        required
        size={Size.Lg}
        value={draft.title}
      />
      {hasTitleIssue && (
        <Text id={TITLE_ISSUE_ID} size={TextSize.Sm} tone={TextTone.Danger}>
          {titleIssue}
        </Text>
      )}
    </Stack>
  );

  return (
    <form className="task-editor" noValidate onSubmit={submitForm}>
      <PanelHeader
        actions={<TaskEditorSaveButton isDirty={isDirty} isSaving={isSaving} />}
        backTo={backTo}
        search={null}
        title={titleField}
      />
      <Stack gap={Space.S6} p={Space.S4}>
        {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
        <Field disabled={isSaving} id={DESCRIPTION_FIELD_ID} label="Description">
          <Textarea
            className="task-editor-description"
            onChange={(event) => updateDraft({ description: event.target.value })}
            placeholder="Write down all the context: details, links, acceptance criteria, next steps"
            value={draft.description}
          />
        </Field>
        <Grid gap={Space.S4} minColumnWidth={META_MIN_COLUMN_WIDTH}>
          <Stack gap={Space.S2}>
            <Text as="span" id={STATUS_LABEL_ID} size={TextSize.Sm} weight={FontWeight.Medium}>
              Status
            </Text>
            <Inline aria-labelledby={STATUS_LABEL_ID} gap={Space.S2} role="group">
              {TASK_STATUSES.map((status) => (
                <Button
                  aria-pressed={status === draft.status}
                  disabled={isSaving}
                  key={status}
                  onClick={() => updateDraft({ status })}
                  variant={
                    status === draft.status ? ButtonVariant.Primary : ButtonVariant.Secondary
                  }
                >
                  <TaskStatusMarker
                    isLabelShown
                    isToned={status !== draft.status}
                    status={status}
                  />
                </Button>
              ))}
            </Inline>
          </Stack>
          <Stack gap={Space.S2}>
            <Field
              disabled={isSaving}
              error={tagsIssue}
              id={TAGS_FIELD_ID}
              label="Tags (comma-separated)"
            >
              <Input
                onChange={(event) => updateDraft({ tagsText: event.target.value })}
                placeholder="work, urgent"
                value={draft.tagsText}
              />
            </Field>
            <TagChips tags={tags} />
          </Stack>
          <Field disabled={isSaving} error={dueIssue} id={DUE_FIELD_ID} label="Due date">
            <Input
              onChange={(event) => updateDraft({ dueTo: event.target.value })}
              type="date"
              value={draft.dueTo}
            />
          </Field>
        </Grid>
        <TaskTimestamps task={task} />
      </Stack>
    </form>
  );
}
