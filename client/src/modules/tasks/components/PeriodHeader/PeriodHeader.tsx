import type { ReactElement } from 'react';
import { PeriodStepper } from '../../../../common/components/PeriodStepper/PeriodStepper';
import { useRegional } from '../../../../common/regional/useRegional';
import { TIME_PERIOD_DEFINITIONS, formatPeriodTitle } from '../../views/periods';
import type { PeriodHeaderProps } from './types';

/** "◀ Saturday, 7 Nov 2026 ▶": the regional Day or Week title between previous/next steps. */
export function PeriodHeader({ headingId, onStep, selection }: PeriodHeaderProps): ReactElement {
  const { settings } = useRegional();
  const { nextLabel, previousLabel } = TIME_PERIOD_DEFINITIONS[selection.kind];
  const title = formatPeriodTitle({ locale: settings.locale, selection });

  return (
    <PeriodStepper
      headingId={headingId}
      nextLabel={nextLabel}
      onStep={onStep}
      previousLabel={previousLabel}
      title={title}
    />
  );
}
