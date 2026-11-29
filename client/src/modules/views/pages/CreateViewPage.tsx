import { Box, BoxSurface, Heading, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import { CreateViewForm } from '../components/CreateViewForm/CreateViewForm';
import { useCreateViewForm } from '../hooks/useCreateViewForm';
import type { CreateViewPageProps } from '../types';

// Area-agnostic "create view" page. The owning area passes the allowed types and decides what
// happens after creating or cancelling, so notes and expenses can mount it unchanged.
export function CreateViewPage({ onCancel, onCreated, types }: CreateViewPageProps): ReactElement {
  const form = useCreateViewForm({ onCreated, types });

  return (
    <Box
      aria-labelledby="create-view-title"
      as="section"
      bordered
      p={Space.S4}
      surface={BoxSurface.Muted}
    >
      <Stack>
        <Heading.H2 id="create-view-title">Create view</Heading.H2>
        <CreateViewForm form={form} onCancel={onCancel} />
      </Stack>
    </Box>
  );
}
