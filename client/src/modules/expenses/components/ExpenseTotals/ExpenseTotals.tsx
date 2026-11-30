import {
  Alert,
  Button,
  ButtonVariant,
  FontWeight,
  Grid,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { LoadState } from '../../../../common/load-state/types';
import { useRegional } from '../../../../common/regional/useRegional';
import { formatMoney, formatSignedMoney } from '../../money';
import type { ExpenseTotalProps, ExpenseTotalsProps } from './types';
import './ExpenseTotals.css';

const TOTALS_MIN_COLUMN_WIDTH = 'var(--expense-total-min-width)';
const FAILURE_MESSAGE = 'Could not load the totals.';
const NO_AMOUNT = 0;

// Picks the tone of the net figure: gained money reads as success, spent money as danger.
const resolveNetTone = (balance: number): TextTone => {
  if (balance === NO_AMOUNT) {
    return TextTone.Default;
  }

  return balance > NO_AMOUNT ? TextTone.Success : TextTone.Danger;
};

// One labelled figure.
function ExpenseTotal({ label, tone, value }: ExpenseTotalProps): ReactElement {
  return (
    <Stack gap={Space.S1}>
      <Text as="span" size={TextSize.Sm} tone={TextTone.Muted}>
        {label}
      </Text>
      <Text
        as="span"
        className="expense-total-value"
        size={TextSize.Lg}
        tone={tone}
        weight={FontWeight.Semibold}
      >
        {value}
      </Text>
    </Stack>
  );
}

/**
 * Spent, gained and net of what a view or search shows, as computed by the backend. While
 * reloading, the previous figures stay visible and are marked busy.
 */
export function ExpenseTotals({ onRetry, state, summary }: ExpenseTotalsProps): ReactElement {
  const { settings } = useRegional();
  const { locale } = settings;

  if (state === LoadState.Failed) {
    return (
      <Stack className="expense-totals" p={Space.S4}>
        <Alert
          action={
            <Button onClick={onRetry} variant={ButtonVariant.Secondary}>
              Retry
            </Button>
          }
          tone={Tone.Danger}
        >
          {FAILURE_MESSAGE}
        </Alert>
      </Stack>
    );
  }

  return (
    <Grid
      aria-busy={state === LoadState.Loading}
      aria-label="Totals"
      className="expense-totals"
      gap={Space.S4}
      minColumnWidth={TOTALS_MIN_COLUMN_WIDTH}
      p={Space.S4}
      role="group"
    >
      <ExpenseTotal
        label="Spent"
        tone={TextTone.Danger}
        value={formatMoney({ amount: summary.spent, locale })}
      />
      <ExpenseTotal
        label="Gained"
        tone={TextTone.Success}
        value={formatMoney({ amount: summary.gained, locale })}
      />
      <ExpenseTotal
        label="Net"
        tone={resolveNetTone(summary.balance)}
        value={formatSignedMoney({ amount: summary.balance, locale })}
      />
    </Grid>
  );
}
