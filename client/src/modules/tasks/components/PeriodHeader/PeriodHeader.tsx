import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ButtonVariant,
  Heading,
  Icon,
  IconButton,
  Inline,
  Justify,
  Space,
  TextAlign,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { useRegional } from '../../../../common/regional/useRegional';
import { PeriodDirection } from '../../types';
import { TIME_PERIOD_DEFINITIONS, formatPeriodTitle } from '../../views/periods';
import type { PeriodHeaderProps } from './types';
import './PeriodHeader.css';

// "◀ Saturday, 7 Nov 2026 ▶": the regional period title between previous/next steps.
export function PeriodHeader({ headingId, onStep, selection }: PeriodHeaderProps): ReactElement {
  const { settings } = useRegional();
  const { nextLabel, previousLabel } = TIME_PERIOD_DEFINITIONS[selection.kind];
  const title = formatPeriodTitle({ locale: settings.locale, selection });

  return (
    <Inline className="period-header" gap={Space.S3} justify={Justify.Between} wrap={false}>
      <IconButton
        icon={
          <Icon>
            <ChevronLeft />
          </Icon>
        }
        label={previousLabel}
        onClick={() => onStep(PeriodDirection.Previous)}
        variant={ButtonVariant.Secondary}
      />
      <Heading.H3 align={TextAlign.Center} id={headingId}>
        {title}
      </Heading.H3>
      <IconButton
        icon={
          <Icon>
            <ChevronRight />
          </Icon>
        }
        label={nextLabel}
        onClick={() => onStep(PeriodDirection.Next)}
        variant={ButtonVariant.Secondary}
      />
    </Inline>
  );
}
