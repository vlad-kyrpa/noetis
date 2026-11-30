import type { ReactNode } from 'react';

export interface SplitPanesProps {
  // Left column, e.g. an area's views list.
  readonly primary: ReactNode;
  // Right column, e.g. the open view or record.
  readonly secondary: ReactNode;
}
