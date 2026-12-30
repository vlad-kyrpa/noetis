import { Button, ButtonVariant, Inline, Space } from 'myralios-ui';
import type { ReactElement } from 'react';
import { CalendarPeriodKind } from '../../types';
import type { PeriodKindSwitchProps } from './types';

const SWITCH_LABEL = 'Period';
const PERIOD_KINDS: readonly CalendarPeriodKind[] = Object.values(CalendarPeriodKind);

const PERIOD_KIND_TO_LABEL: Readonly<Record<CalendarPeriodKind, string>> = {
  [CalendarPeriodKind.Week]: 'Week',
  [CalendarPeriodKind.Month]: 'Month',
};

/** Chooses whether the calendar lists a week or a month. */
export function PeriodKindSwitch({ kind, onSelect }: PeriodKindSwitchProps): ReactElement {
  return (
    <Inline aria-label={SWITCH_LABEL} gap={Space.S2} role="group">
      {PERIOD_KINDS.map((option) => {
        const isListed = option === kind;

        return (
          <Button
            aria-pressed={isListed}
            key={option}
            onClick={() => onSelect(option)}
            variant={isListed ? ButtonVariant.Primary : ButtonVariant.Secondary}
          >
            {PERIOD_KIND_TO_LABEL[option]}
          </Button>
        );
      })}
    </Inline>
  );
}
