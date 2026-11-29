import { Heading } from 'myralios-ui';
import type { ReactElement } from 'react';

// Provides the shared landing page for the application.
export function HomePage(): ReactElement {
  return (
    <section aria-labelledby="home-page-title">
      <Heading.H1 id="home-page-title">Home</Heading.H1>
    </section>
  );
}
