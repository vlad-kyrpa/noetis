import {
  Alert,
  Box,
  BoxSurface,
  Button,
  Container,
  ContainerSize,
  Field,
  Heading,
  Input,
  Link,
  Space,
  Stack,
  Text,
  TextTone,
  Tone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { routes } from '../../../routes';
import { LoginFormState, useLoginForm } from '../hooks/useLoginForm';

interface SubmitLoginFormParams {
  event: FormEvent<HTMLFormElement>;
  submit: () => Promise<void>;
}

// Prevents browser navigation so the hook can validate and submit credentials first.
const submitLoginForm = ({ event, submit }: SubmitLoginFormParams): void => {
  event.preventDefault();
  void submit();
};

// Provides the entry route for existing users.
export function LoginPage(): ReactElement {
  const { errorMessage, identifier, password, setIdentifier, setPassword, state, submit } =
    useLoginForm();
  const isSubmitting = state === LoginFormState.Loading;
  const submitLabel = isSubmitting ? 'Logging in…' : 'Log in';

  return (
    <Container aria-labelledby="login-title" as="section" py={Space.S7} size={ContainerSize.Sm}>
      <Box bordered p={Space.S6} surface={BoxSurface.Muted}>
        <Stack>
          <Heading.H1 id="login-title">Log in</Heading.H1>
          {errorMessage !== undefined && <Alert tone={Tone.Danger}>{errorMessage}</Alert>}
          <Text tone={TextTone.Muted}>Welcome back.</Text>
          <Stack
            as="form"
            my={Space.S6}
            noValidate
            onSubmit={(event: FormEvent<HTMLFormElement>) => submitLoginForm({ event, submit })}
          >
            <Field disabled={isSubmitting} id="login-identifier" label="Email or username" required>
              <Input
                autoComplete="username"
                name="identifier"
                onChange={(event) => setIdentifier(event.target.value)}
                value={identifier}
              />
            </Field>
            <Field disabled={isSubmitting} id="login-password" label="Password" required>
              <Input
                autoComplete="current-password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                value={password}
              />
            </Field>
            <Button disabled={isSubmitting} fullWidth type="submit">
              {submitLabel}
            </Button>
          </Stack>
          <Text tone={TextTone.Muted}>
            Need an account?{' '}
            <Link as={RouterLink} to={routes.register}>
              Register
            </Link>
          </Text>
        </Stack>
      </Box>
    </Container>
  );
}
