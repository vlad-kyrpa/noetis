import type { ReactNode } from 'react';

export interface AreaPageHeaderProps {
  // Shown after the heading, e.g. the expenses balance; omit it for a plain heading.
  readonly aside?: ReactNode;
  // The heading's id, so the page section can be labelled by it.
  readonly headingId: string;
  readonly title: string;
}
