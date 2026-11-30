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
import { PeriodDirection } from '../../regional/types';
import type { PeriodStepperProps } from './types';
import './PeriodStepper.css';

/** "◀ title ▶": a period heading between previous/next steps, shared by every period view. */
export function PeriodStepper({
  headingId,
  nextLabel,
  onStep,
  previousLabel,
  title,
}: PeriodStepperProps): ReactElement {
  return (
    <Inline className="period-stepper" gap={Space.S3} justify={Justify.Between} wrap={false}>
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
