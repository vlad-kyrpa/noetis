import type { ButtonVariant } from 'myralios-ui';

/** One answer to a confirmation. */
export interface ConfirmationChoice {
  readonly label: string;
  readonly onChoose: () => void;
}

/** A question with its answers; `variant` marks destructive ones. */
export interface ChoiceConfirmationProps {
  readonly choices: readonly ConfirmationChoice[];
  readonly isBusy: boolean;
  readonly onCancel: () => void;
  readonly question: string;
  readonly variant: ButtonVariant;
}
