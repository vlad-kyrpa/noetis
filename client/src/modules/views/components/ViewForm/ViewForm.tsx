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
import { ViewFormState } from '../../types';
import { VIEW_TYPE_DEFINITIONS } from '../../view-types';
import type { ViewFormProps } from './types';

const TITLE_FIELD_ID = 'view-title-field';
const TAGS_FIELD_ID = 'view-tags';
const TYPE_PICKER_LABEL_ID = 'view-type-label';
const TAGS_PLACEHOLDER = 'work, urgent';
// The picker only makes sense when the owning area allows more than one type.
const MIN_TYPES_FOR_PICKER = 2;

// Renders the fields shared by the create and edit view forms. The type picker appears only for
// several types; tag chips preview the lower-cased labels exactly as they will be saved.
export function ViewForm({
  form,
  onCancel,
  submitLabel,
  submittingLabel,
}: ViewFormProps): ReactElement {
  const { feedback, setTagsText, setTitle, setType, state, submit, tags, types, values } = form;
  const isSubmitting = state === ViewFormState.Submitting;
  const hasTypePicker = types.length >= MIN_TYPES_FOR_PICKER;
  const hasFormMessage = feedback.message !== null;
  const typeOptions = types.map((type) => {
    const isSelected = type === values.type;

    return {
      isSelected,
      label: VIEW_TYPE_DEFINITIONS[type].label,
      type,
      variant: isSelected ? ButtonVariant.Primary : ButtonVariant.Secondary,
    };
  });
  const buttonLabel = isSubmitting ? submittingLabel : submitLabel;

  // Keeps the browser from navigating so the hook can validate and send the view.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void submit();
  };

  return (
    <Stack as="form" noValidate onSubmit={submitForm}>
      {hasFormMessage && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      {hasTypePicker && (
        <Stack gap={Space.S2}>
          <Text as="span" id={TYPE_PICKER_LABEL_ID} size={TextSize.Sm} weight={FontWeight.Medium}>
            Type
          </Text>
          <Inline aria-labelledby={TYPE_PICKER_LABEL_ID} gap={Space.S2} role="group">
            {typeOptions.map(({ isSelected, label, type, variant }) => (
              <Button
                aria-pressed={isSelected}
                disabled={isSubmitting}
                key={type}
                onClick={() => setType(type)}
                variant={variant}
              >
                {label}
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
          {buttonLabel}
        </Button>
      </Inline>
    </Stack>
  );
}
