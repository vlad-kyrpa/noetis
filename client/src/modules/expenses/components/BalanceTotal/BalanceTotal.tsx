import { FontWeight, Inline, Space, Text, TextSize, TextTone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { LoadState } from '../../../../common/load-state/types';
import { useRegional } from '../../../../common/regional/useRegional';
import { formatSignedMoney } from '../../money';
import type { BalanceTotalProps, ResolveBalanceLabelParams } from './types';

const NO_AMOUNT = 0;
const LOADING_LABEL = '…';
const UNAVAILABLE_LABEL = 'Unavailable';

// Picks the balance tone: money ahead reads as success, money behind as danger.
const resolveBalanceTone = (balance: number): TextTone => {
  if (balance === NO_AMOUNT) {
    return TextTone.Default;
  }

  return balance > NO_AMOUNT ? TextTone.Success : TextTone.Danger;
};

// Labels the balance while it is loading or failed, so the header never shows a stale zero.
const resolveBalanceLabel = ({ label, state }: ResolveBalanceLabelParams): string => {
  if (state === LoadState.Failed) {
    return UNAVAILABLE_LABEL;
  }

  return state === LoadState.Ready ? label : LOADING_LABEL;
};

/** The current total of every record, shown next to the Expenses heading. */
export function BalanceTotal({ balance, state }: BalanceTotalProps): ReactElement {
  const { settings } = useRegional();
  const label = resolveBalanceLabel({
    label: formatSignedMoney({ amount: balance, locale: settings.locale }),
    state,
  });
  const tone = state === LoadState.Ready ? resolveBalanceTone(balance) : TextTone.Muted;

  return (
    <Inline aria-live="polite" gap={Space.S2}>
      <Text as="span" size={TextSize.Sm} tone={TextTone.Muted}>
        Balance
      </Text>
      <Text as="span" size={TextSize.Xl} tone={tone} weight={FontWeight.Semibold}>
        {label}
      </Text>
    </Inline>
  );
}
