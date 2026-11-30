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
  Textarea,
  Tone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { NoteFormState } from '../../types';
import type { NoteFormProps } from './types';
import './NoteForm.css';

const TITLE_FIELD_ID = 'note-form-title';
const TAGS_FIELD_ID = 'note-form-tags';
const BODY_FIELD_ID = 'note-form-body';

/** The note fields shared by create and edit: title, tags (previewed as saved) and body. */
export function NoteForm({ form, isSubmitAllowed, labels, onCancel }: NoteFormProps): ReactElement {
  const { draft, feedback, state, submit, tags, updateDraft } = form;
  const isSubmitting = state === NoteFormState.Submitting;
  const { tags: tagsIssue, title: titleIssue } = feedback.issues;
  const submitLabel = isSubmitting ? labels.submitting : labels.submit;
  const isSubmitDisabled = isSubmitting || !isSubmitAllowed;

  // Keeps the browser from navigating so the hook can validate and send the note.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!isSubmitDisabled) {
      void submit();
    }
  };

  return (
    <Stack as="form" noValidate onSubmit={submitForm}>
      {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      <Field disabled={isSubmitting} error={titleIssue} id={TITLE_FIELD_ID} label="Title" required>
        <Input
          onChange={(event) => updateDraft({ title: event.target.value })}
          placeholder="e.g. Reading list"
          value={draft.title}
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
            onChange={(event) => updateDraft({ tagsText: event.target.value })}
            placeholder="work, ideas"
            value={draft.tagsText}
          />
        </Field>
        <TagChips tags={tags} />
      </Stack>
      <Field disabled={isSubmitting} id={BODY_FIELD_ID} label="Body">
        <Textarea
          className="note-form-body"
          onChange={(event) => updateDraft({ body: event.target.value })}
          placeholder="Write the note"
          value={draft.body}
        />
      </Field>
      <Inline gap={Space.S3} justify={Justify.End}>
        {onCancel !== null && (
          <Button disabled={isSubmitting} onClick={onCancel} variant={ButtonVariant.Secondary}>
            Cancel
          </Button>
        )}
        <Button disabled={isSubmitDisabled} type="submit">
          {submitLabel}
        </Button>
      </Inline>
    </Stack>
  );
}
