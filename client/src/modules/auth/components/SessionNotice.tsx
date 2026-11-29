import { Alert, Button, ButtonVariant, Tone } from 'myralios-ui';
import type { ReactElement } from 'react';

interface SessionUnavailableProps {
  onRetry: () => void;
}

// Tells the user their stored session is being verified so guarded routes do not flash.
export function SessionPending(): ReactElement {
  return <Alert tone={Tone.Info}>Checking session…</Alert>;
}

// Explains that the server could not confirm the session, without logging the user out.
export function SessionUnavailable({ onRetry }: SessionUnavailableProps): ReactElement {
  return (
    <Alert
      action={
        <Button onClick={onRetry} variant={ButtonVariant.Secondary}>
          Retry
        </Button>
      }
      tone={Tone.Danger}
    >
      Unable to reach the server. Your session is still saved.
    </Alert>
  );
}
