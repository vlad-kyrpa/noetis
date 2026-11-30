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
import { ExpenseDirection, ExpenseFormState } from '../../types';
import type { ExpenseFormProps } from './types';

const DIRECTION_LABEL_ID = 'expense-form-direction-label';
const AMOUNT_FIELD_ID = 'expense-form-amount';
const DESCRIPTION_FIELD_ID = 'expense-form-description';
const TAGS_FIELD_ID = 'expense-form-tags';
const EXPENSE_DIRECTIONS: readonly ExpenseDirection[] = Object.values(ExpenseDirection);

// How each direction is named on its toggle button.
const DIRECTION_TO_LABEL: Readonly<Record<ExpenseDirection, string>> = {
  [ExpenseDirection.Spent]: 'Expense',
  [ExpenseDirection.Gained]: 'Income',
};

/**
 * The record fields shared by create and edit: direction, unsigned amount, description and tags
 * (previewed as saved). The direction decides the stored sign.
 */
export function ExpenseForm({
  form,
  isSubmitAllowed,
  labels,
  onCancel,
}: ExpenseFormProps): ReactElement {
  const { draft, feedback, state, submit, tags, updateDraft } = form;
  const isSubmitting = state === ExpenseFormState.Submitting;
  const { amount: amountIssue, description: descriptionIssue, tags: tagsIssue } = feedback.issues;
  const submitLabel = isSubmitting ? labels.submitting : labels.submit;
  const isSubmitDisabled = isSubmitting || !isSubmitAllowed;

  // Keeps the browser from navigating so the hook can validate and send the record.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!isSubmitDisabled) {
      void submit();
    }
  };

  return (
    <Stack as="form" noValidate onSubmit={submitForm}>
      {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      <Stack gap={Space.S2}>
        <Text as="span" id={DIRECTION_LABEL_ID} size={TextSize.Sm} weight={FontWeight.Medium}>
          Type
        </Text>
        <Inline aria-labelledby={DIRECTION_LABEL_ID} gap={Space.S2} role="group">
          {EXPENSE_DIRECTIONS.map((direction) => (
            <Button
              aria-pressed={direction === draft.direction}
              disabled={isSubmitting}
              key={direction}
              onClick={() => updateDraft({ direction })}
              variant={
                direction === draft.direction ? ButtonVariant.Primary : ButtonVariant.Secondary
              }
            >
              {DIRECTION_TO_LABEL[direction]}
            </Button>
          ))}
        </Inline>
      </Stack>
      <Field
        disabled={isSubmitting}
        error={amountIssue}
        id={AMOUNT_FIELD_ID}
        label="Amount"
        required
      >
        <Input
          autoFocus
          inputMode="decimal"
          onChange={(event) => updateDraft({ amountText: event.target.value })}
          placeholder="e.g. 12.50"
          value={draft.amountText}
        />
      </Field>
      <Field
        disabled={isSubmitting}
        error={descriptionIssue}
        id={DESCRIPTION_FIELD_ID}
        label="Description"
      >
        <Input
          onChange={(event) => updateDraft({ description: event.target.value })}
          placeholder="e.g. Groceries"
          value={draft.description}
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
            placeholder="food, home"
            value={draft.tagsText}
          />
        </Field>
        <TagChips tags={tags} />
      </Stack>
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
