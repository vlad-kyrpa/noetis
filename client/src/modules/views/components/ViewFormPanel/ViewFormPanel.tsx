import { Box, BoxSurface, Heading, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import type { ViewFormPanelProps } from './types';

const HEADING_ID = 'view-form-title';

// The titled panel the create and edit view pages share.
export function ViewFormPanel({ children, heading }: ViewFormPanelProps): ReactElement {
  return (
    <Box aria-labelledby={HEADING_ID} as="section" bordered p={Space.S4} surface={BoxSurface.Muted}>
      <Stack>
        <Heading.H2 id={HEADING_ID}>{heading}</Heading.H2>
        {children}
      </Stack>
    </Box>
  );
}
