import type { LoadState } from '../../../common/load-state/types';
import type { CalendarPeriodKind } from '../types';

/** Which period the route lists. */
export interface CalendarPageProps {
  readonly kind: CalendarPeriodKind;
}

/** Why there is no event to edit. */
export interface EventDetailsStatusProps {
  readonly backTo: string;
  readonly isMissing: boolean;
  readonly reload: () => void;
  readonly state: LoadState;
}
