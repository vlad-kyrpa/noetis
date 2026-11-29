import {
  Alert,
  Button,
  ButtonVariant,
  Field,
  FontWeight,
  Inline,
  Input,
  Justify,
  Space,
  Stack,
  Text,
  TextSize,
  Tone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { CreateViewFormState } from '../../types';
import { VIEW_TYPE_DEFINITIONS } from '../../view-types';
import type { CreateViewFormProps } from './types';

const TITLE_FIELD_ID = 'create-view-title-field';
const TAGS_FIELD_ID = 'create-view-tags';
const TYPE_PICKER_LABEL_ID = 'create-view-type-label';
const TAGS_PLACEHOLDER = 'work, urgent';
// The picker only makes sense when the owning area allows more than one type.
const MIN_TYPES_FOR_PICKER = 2;

// Renders the reusable create view fields. The type picker appears only for several types; tag
// chips preview the lower-cased labels exactly as they will be saved.
export function CreateViewForm({ form, onCancel }: CreateViewFormProps): ReactElement {
  const { feedback, setTagsText, setTitle, setType, state, submit, tags, types, values } = form;
  const isSubmitting = state === CreateViewFormState.Submitting;
  const hasTypePicker = types.length >= MIN_TYPES_FOR_PICKER;
  const submitLabel = isSubmitting ? 'Creating…' : 'Create view';

  // Keeps the browser from navigating so the hook can validate and send the view.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void submit();
  };

  return (
    <Stack as="form" noValidate onSubmit={submitForm}>
      {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      {hasTypePicker && (
        <Stack gap={Space.S2}>
          <Text as="span" id={TYPE_PICKER_LABEL_ID} size={TextSize.Sm} weight={FontWeight.Medium}>
            Type
          </Text>
          <Inline aria-labelledby={TYPE_PICKER_LABEL_ID} gap={Space.S2} role="group">
            {types.map((type) => (
              <Button
                aria-pressed={type === values.type}
                disabled={isSubmitting}
                key={type}
                onClick={() => setType(type)}
                variant={type === values.type ? ButtonVariant.Primary : ButtonVariant.Secondary}
              >
                {VIEW_TYPE_DEFINITIONS[type].label}
              </Button>
            ))}
          </Inline>
        </Stack>
      )}
      <Field
        disabled={isSubmitting}
        error={feedback.issues.title}
        id={TITLE_FIELD_ID}
        label="Title"
        required
      >
        <Input
          onChange={(event) => setTitle(event.target.value)}
          placeholder={VIEW_TYPE_DEFINITIONS[values.type].titlePlaceholder}
          value={values.title}
        />
      </Field>
      <Stack gap={Space.S2}>
        <Field
          disabled={isSubmitting}
          error={feedback.issues.tags}
          id={TAGS_FIELD_ID}
          label="Tags (comma-separated)"
        >
          <Input
            onChange={(event) => setTagsText(event.target.value)}
            placeholder={TAGS_PLACEHOLDER}
            value={values.tagsText}
          />
        </Field>
        <TagChips tags={tags} />
      </Stack>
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
