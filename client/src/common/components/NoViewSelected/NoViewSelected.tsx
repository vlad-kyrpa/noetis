import { Box, BoxSurface } from 'myralios-ui';
import type { ReactElement } from 'react';
import { PanelPlaceholder } from '../PanelPlaceholder/PanelPlaceholder';

/** Fills the right column of an area's split layout until a view or a search is opened. */
export function NoViewSelected(): ReactElement {
  return (
    <Box aria-label="No view selected" as="section" bordered surface={BoxSurface.Muted}>
      <PanelPlaceholder>Pick a view on the left, or search above</PanelPlaceholder>
    </Box>
  );
}
