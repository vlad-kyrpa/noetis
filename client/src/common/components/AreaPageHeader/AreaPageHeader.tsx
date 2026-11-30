import { Heading } from 'myralios-ui';
import type { ReactElement } from 'react';
import type { AreaPageHeaderProps } from './types';
import './AreaPageHeader.css';

/** The top heading of an area page (Tasks, Notes, Expenses), kept clear of the + bookmark. */
export function AreaPageHeader({ aside, headingId, title }: AreaPageHeaderProps): ReactElement {
  return (
    <header className="area-page-header">
      <Heading.H1 id={headingId}>{title}</Heading.H1>
      {aside}
    </header>
  );
}
