import {
  Alert,
  Button,
  ButtonVariant,
  Inline,
  Justify,
  Space,
  Stack,
  Text,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import type { DeleteViewConfirmationProps } from '../../types';
import './DeleteViewConfirmation.css';

const QUESTION_ID = 'delete-view-question';

// Asks before a view is deleted, inside the view's own panel; a failure stays here for a retry.
export function DeleteViewConfirmation({
  failureMessage,
  isDeleting,
  onCancel,
  onConfirm,
  viewTitle,
}: DeleteViewConfirmationProps): ReactElement {
  const hasFailed = failureMessage !== null;
  const confirmLabel = isDeleting ? 'Deleting…' : 'Delete';

  return (
    <Stack
      aria-labelledby={QUESTION_ID}
      className="delete-view-confirmation"
      gap={Space.S3}
      px={Space.S4}
      py={Space.S3}
      role="group"
    >
      {hasFailed && <Alert tone={Tone.Danger}>{failureMessage}</Alert>}
      <Text id={QUESTION_ID}>
        Delete the view “{viewTitle}”? Its records are kept; only the view is removed.
      </Text>
      <Inline gap={Space.S3} justify={Justify.End}>
        {/* Takes the focus the closed menu left behind, on the safe choice. */}
        <Button
          autoFocus
          disabled={isDeleting}
          onClick={onCancel}
          variant={ButtonVariant.Secondary}
        >
          Cancel
        </Button>
        <Button disabled={isDeleting} onClick={onConfirm} variant={ButtonVariant.Danger}>
          {confirmLabel}
        </Button>
      </Inline>
    </Stack>
  );
}
