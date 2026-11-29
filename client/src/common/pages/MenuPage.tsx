import {
  Box,
  BoxSurface,
  Button,
  Container,
  ContainerSize,
  Heading,
  Space,
  Stack,
  Text,
  TextTone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { useAuth } from '../../modules/auth/context/useAuth';

// Shows who is signed in and lets them end the session; the route guard handles the redirect.
export function MenuPage(): ReactElement {
  const { logout, user } = useAuth();

  return (
    <Container aria-labelledby="menu-page-title" as="section" py={Space.S7} size={ContainerSize.Sm}>
      <Box bordered p={Space.S6} surface={BoxSurface.Muted}>
        <Stack>
          <Heading.H1 id="menu-page-title">Menu</Heading.H1>
          <Text tone={TextTone.Muted}>
            signed in as <strong>{user?.username}</strong>
          </Text>
          <Button onClick={() => void logout()}>Log out</Button>
        </Stack>
      </Box>
    </Container>
  );
}
