import type { PeriodDirection } from '../../../../common/regional/types';
import type { PeriodSelection } from '../../types';

export interface PeriodHeaderProps {
  readonly headingId: string;
  readonly onStep: (direction: PeriodDirection) => void;
  readonly selection: PeriodSelection;
}
