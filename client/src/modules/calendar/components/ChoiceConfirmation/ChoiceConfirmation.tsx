import { Button, ButtonVariant, Inline, Justify, Space, Stack, Text } from 'myralios-ui';
import { useId } from 'react';
import type { ReactElement } from 'react';
import type { ChoiceConfirmationProps } from './types';
import './ChoiceConfirmation.css';

// Asks before a change, inside the event's own panel. Cancel, the safe choice, takes focus.
export function ChoiceConfirmation({
  choices,
  isBusy,
  onCancel,
  question,
  variant,
}: ChoiceConfirmationProps): ReactElement {
  const questionId = useId();

  return (
    <Stack
      aria-labelledby={questionId}
      className="choice-confirmation"
      gap={Space.S3}
      py={Space.S3}
      role="group"
    >
      <Text id={questionId}>{question}</Text>
      <Inline gap={Space.S3} justify={Justify.End}>
        <Button autoFocus disabled={isBusy} onClick={onCancel} variant={ButtonVariant.Secondary}>
          Cancel
        </Button>
        {choices.map(({ label, onChoose }) => (
          <Button disabled={isBusy} key={label} onClick={onChoose} variant={variant}>
            {label}
          </Button>
        ))}
      </Inline>
    </Stack>
  );
}
