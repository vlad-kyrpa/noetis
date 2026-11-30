import type { PeriodDirection } from '../../regional/types';

export interface PeriodStepperProps {
  readonly headingId: string;
  // Accessible names of the ◀ / ▶ buttons, e.g. "Previous week".
  readonly nextLabel: string;
  readonly onStep: (direction: PeriodDirection) => void;
  readonly previousLabel: string;
  // The period shown between the steps, e.g. "November 2026".
  readonly title: string;
}
