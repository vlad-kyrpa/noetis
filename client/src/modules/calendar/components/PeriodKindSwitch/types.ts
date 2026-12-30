import type { CalendarPeriodKind } from '../../types';

/** The listed period kind and how to change it. */
export interface PeriodKindSwitchProps {
  readonly kind: CalendarPeriodKind;
  readonly onSelect: (kind: CalendarPeriodKind) => void;
}
