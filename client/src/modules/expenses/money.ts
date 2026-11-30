import { fail, ok } from '../../common/result/result';
import type { Result } from '../../common/result/types';
import { AmountIssue, ExpenseDirection } from './types';
import type { FormatMoneyParams } from './types';

// Amounts are stored in minor units (cents), so every sum stays an exact integer.
const MINOR_UNITS_PER_MAJOR = 100;
const FRACTION_DIGITS = 2;
// An unsigned amount: whole units, optionally followed by one or two decimals.
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const DECIMAL_COMMA = ',';
const DECIMAL_POINT = '.';
const FRACTION_PAD = '0';
const WHITESPACE = /\s/g;
const NO_AMOUNT = 0;

const MONEY_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: FRACTION_DIGITS,
  minimumFractionDigits: FRACTION_DIGITS,
};

const SIGNED_MONEY_FORMAT: Intl.NumberFormatOptions = {
  ...MONEY_FORMAT,
  signDisplay: 'exceptZero',
};

const DIRECTION_TO_SIGN: Readonly<Record<ExpenseDirection, number>> = {
  [ExpenseDirection.Spent]: -1,
  [ExpenseDirection.Gained]: 1,
};

/** Formats minor units for the locale without a sign, e.g. 1250 → "12.50". */
export const formatMoney = ({ amount, locale }: FormatMoneyParams): string =>
  new Intl.NumberFormat(locale, MONEY_FORMAT).format(amount / MINOR_UNITS_PER_MAJOR);

/** Formats minor units with an explicit sign, e.g. -1250 → "-12.50", 300000 → "+3,000.00". */
export const formatSignedMoney = ({ amount, locale }: FormatMoneyParams): string =>
  new Intl.NumberFormat(locale, SIGNED_MONEY_FORMAT).format(amount / MINOR_UNITS_PER_MAJOR);

/** Turns stored minor units back into the unsigned text the amount field edits, e.g. "12.50". */
export const formatAmountText = (amount: number): string =>
  (Math.abs(amount) / MINOR_UNITS_PER_MAJOR).toFixed(FRACTION_DIGITS);

/** Reads which way a stored amount moved money. */
export const directionOf = (amount: number): ExpenseDirection =>
  amount < NO_AMOUNT ? ExpenseDirection.Spent : ExpenseDirection.Gained;

interface ParseAmountParams {
  readonly amountText: string;
  readonly direction: ExpenseDirection;
}

/**
 * Parses the typed amount into signed minor units. A decimal comma is read as a point, and the
 * integer math (whole × 100 + cents) avoids float rounding such as 0.29 × 100 = 28.999….
 */
export const parseAmount = ({
  amountText,
  direction,
}: ParseAmountParams): Result<number, AmountIssue> => {
  const normalized = amountText.replace(WHITESPACE, '').replace(DECIMAL_COMMA, DECIMAL_POINT);

  if (normalized === '') {
    return fail(AmountIssue.Missing);
  }

  if (!AMOUNT_PATTERN.test(normalized)) {
    return fail(AmountIssue.Invalid);
  }

  const [whole = '', fraction = ''] = normalized.split(DECIMAL_POINT);
  const minorUnits =
    Number(whole) * MINOR_UNITS_PER_MAJOR + Number(fraction.padEnd(FRACTION_DIGITS, FRACTION_PAD));

  if (!Number.isSafeInteger(minorUnits)) {
    return fail(AmountIssue.TooLarge);
  }

  return minorUnits === NO_AMOUNT
    ? fail(AmountIssue.Zero)
    : ok(minorUnits * DIRECTION_TO_SIGN[direction]);
};
