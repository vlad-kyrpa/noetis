import {
  Alert,
  Button,
  ButtonVariant,
  FontWeight,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { LoadState } from '../../../../common/load-state/types';
import { createReturnToState } from '../../../../common/navigation/return-to';
import { formatTimestamp } from '../../../../common/regional/format-date';
import { useRegional } from '../../../../common/regional/useRegional';
import { directionOf, formatSignedMoney } from '../../money';
import { ExpenseDirection } from '../../types';
import { createExpenseDetailsPath } from '../../views/expense-path';
import type { ExpenseListProps, ExpenseRowProps } from './types';
import './ExpenseList.css';

const LOADING_MESSAGE = 'Loading records…';
const FAILURE_MESSAGE = 'Could not load records.';
const NO_DESCRIPTION = 'No description';

// Spent money reads as danger, gained money as success.
const DIRECTION_TO_TONE: Readonly<Record<ExpenseDirection, TextTone>> = {
  [ExpenseDirection.Spent]: TextTone.Danger,
  [ExpenseDirection.Gained]: TextTone.Success,
};

// One record linking to its details: description, tags, when it happened and the signed
// amount. The link carries the current list URL so the details can return to it.
function ExpenseRow({ expense }: ExpenseRowProps): ReactElement {
  const { settings } = useRegional();
  const { locale, timeZone } = settings;
  const { pathname, search } = useLocation();
  const hasDescription = expense.description !== null;
  const descriptionLabel = expense.description ?? NO_DESCRIPTION;
  const descriptionTone = hasDescription ? TextTone.Default : TextTone.Muted;
  const amountLabel = formatSignedMoney({ amount: expense.amount, locale });
  const amountTone = DIRECTION_TO_TONE[directionOf(expense.amount)];
  const timeLabel = formatTimestamp({ locale, timeZone, timestamp: expense.createdAt });

  return (
    <li className="expense-row">
      <NavLink
        className="expense-row-link"
        state={createReturnToState(`${pathname}${search}`)}
        to={createExpenseDetailsPath(expense.id)}
      >
        <Text as="span" className="expense-row-description" tone={descriptionTone}>
          {descriptionLabel}
        </Text>
        <TagChips tags={expense.tags} />
        <Text
          as="time"
          className="expense-row-time"
          dateTime={expense.createdAt}
          size={TextSize.Sm}
          tone={TextTone.Muted}
        >
          {timeLabel}
        </Text>
        <Text
          as="span"
          className="expense-row-amount"
          tone={amountTone}
          weight={FontWeight.Semibold}
        >
          {amountLabel}
        </Text>
      </NavLink>
    </li>
  );
}

/**
 * Renders the records' loading, failure and empty states, or the rows. While reloading, the
 * previous rows stay visible and are marked busy.
 */
export function ExpenseList({
  emptyMessage,
  expenses,
  onRetry,
  state,
}: ExpenseListProps): ReactElement {
  const isLoading = state === LoadState.Loading;

  if (state === LoadState.Failed) {
    return (
      <Stack p={Space.S4}>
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

  if (isLoading && expenses.length === 0) {
    return (
      <Stack p={Space.S4}>
        <Alert tone={Tone.Info}>{LOADING_MESSAGE}</Alert>
      </Stack>
    );
  }

  if (expenses.length === 0) {
    return (
      <Stack p={Space.S4}>
        <Text tone={TextTone.Muted}>{emptyMessage}</Text>
      </Stack>
    );
  }

  return (
    <ul aria-busy={isLoading} className="expense-list expense-rows">
      {expenses.map((expense) => (
        <ExpenseRow expense={expense} key={expense.id} />
      ))}
    </ul>
  );
}
