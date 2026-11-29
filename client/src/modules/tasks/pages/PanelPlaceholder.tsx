import { Align, Justify, Space, Stack, Text, TextAlign, TextTone } from 'myralios-ui';
import type { ReactElement, ReactNode } from 'react';
import './PanelPlaceholder.css';

interface PanelPlaceholderProps {
  // A short note, optionally followed by an action such as retry.
  readonly children: ReactNode;
}

// Fills an empty task panel with a centred, muted note so the panel keeps its height.
export function PanelPlaceholder({ children }: PanelPlaceholderProps): ReactElement {
  return (
    <Stack
      align={Align.Center}
      className="panel-placeholder"
      gap={Space.S3}
      justify={Justify.Center}
      p={Space.S6}
    >
      <Text align={TextAlign.Center} tone={TextTone.Muted}>
        {children}
      </Text>
    </Stack>
  );
}
