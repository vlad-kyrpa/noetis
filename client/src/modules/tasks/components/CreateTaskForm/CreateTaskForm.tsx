import {
  Alert,
  Button,
  ButtonVariant,
  Field,
  Inline,
  Input,
  Justify,
  Space,
  Stack,
  Tone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { CreateTaskFormState } from '../../types';
import type { CreateTaskFormProps } from './types';

const TITLE_FIELD_ID = 'create-task-title-field';
const TAGS_FIELD_ID = 'create-task-tags';
const DUE_FIELD_ID = 'create-task-due';

// Renders the quick create task fields: title, tags (previewed as saved) and due date.
export function CreateTaskForm({ form, onCancel }: CreateTaskFormProps): ReactElement {
  const { feedback, setDueTo, setTagsText, setTitle, state, submit, tags, values } = form;
  const isSubmitting = state === CreateTaskFormState.Submitting;
  const { dueTo: dueIssue, tags: tagsIssue, title: titleIssue } = feedback.issues;
  const submitLabel = isSubmitting ? 'Creating…' : 'Create task';

  // Keeps the browser from navigating so the hook can validate and send the task.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void submit();
  };

  return (
    <Stack as="form" noValidate onSubmit={submitForm} p={Space.S4}>
      {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      <Field disabled={isSubmitting} error={titleIssue} id={TITLE_FIELD_ID} label="Title" required>
        <Input
          autoFocus
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Review the release plan"
          value={values.title}
        />
      </Field>
      <Stack gap={Space.S2}>
        <Field
          disabled={isSubmitting}
          error={tagsIssue}
          id={TAGS_FIELD_ID}
          label="Tags (comma-separated)"
        >
          <Input
            onChange={(event) => setTagsText(event.target.value)}
            placeholder="work, urgent"
            value={values.tagsText}
          />
        </Field>
        <TagChips tags={tags} />
      </Stack>
      <Field disabled={isSubmitting} error={dueIssue} id={DUE_FIELD_ID} label="Due date">
        <Input
          onChange={(event) => setDueTo(event.target.value)}
          type="date"
          value={values.dueTo}
        />
      </Field>
      <Inline gap={Space.S3} justify={Justify.End}>
        <Button disabled={isSubmitting} onClick={onCancel} variant={ButtonVariant.Secondary}>
          Cancel
        </Button>
        <Button disabled={isSubmitting} type="submit">
          {submitLabel}
        </Button>
      </Inline>
    </Stack>
  );
}
