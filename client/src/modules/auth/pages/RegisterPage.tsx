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
import { Navigate, Link as RouterLink } from 'react-router-dom';
import { routes } from '../../../routes';
import { RegisterFormState, useRegisterForm } from '../hooks/useRegisterForm';

interface SubmitRegisterFormParams {
  event: FormEvent<HTMLFormElement>;
  submit: () => Promise<void>;
}

// Prevents browser navigation so the hook can validate and submit registration details first.
const submitRegisterForm = ({ event, submit }: SubmitRegisterFormParams): void => {
  event.preventDefault();
  void submit();
};

// Provides the entry route for users creating a new account, who then log in with it.
export function RegisterPage(): ReactElement {
  const {
    email,
    errorMessage,
    password,
    setEmail,
    setPassword,
    setUsername,
    state,
    submit,
    username,
  } = useRegisterForm();
  const isSubmitting = state === RegisterFormState.Loading;
  const isRegistered = state === RegisterFormState.Success;
  const submitLabel = isSubmitting ? 'Registering…' : 'Register';

  if (isRegistered) {
    return <Navigate replace to={routes.login} />;
  }

  return (
    <Container aria-labelledby="register-title" as="section" py={Space.S7} size={ContainerSize.Sm}>
      <Box bordered p={Space.S6} surface={BoxSurface.Muted}>
        <Stack>
          <Heading.H1 id="register-title">Register</Heading.H1>
          {errorMessage !== undefined && <Alert tone={Tone.Danger}>{errorMessage}</Alert>}
          <Text tone={TextTone.Muted}>Create an account to start organizing your work.</Text>
          <Stack
            as="form"
            my={Space.S6}
            noValidate
            onSubmit={(event: FormEvent<HTMLFormElement>) => submitRegisterForm({ event, submit })}
          >
            <Field disabled={isSubmitting} id="register-username" label="Username" required>
              <Input
                autoComplete="username"
                name="username"
                onChange={(event) => setUsername(event.target.value)}
                value={username}
              />
            </Field>
            <Field disabled={isSubmitting} id="register-email" label="Email" required>
              <Input
                autoComplete="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                value={email}
              />
            </Field>
            <Field disabled={isSubmitting} id="register-password" label="Password" required>
              <Input
                autoComplete="new-password"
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
            Already have an account?{' '}
            <Link as={RouterLink} to={routes.login}>
              Log in
            </Link>
          </Text>
        </Stack>
      </Box>
    </Container>
  );
}
