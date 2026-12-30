/** Moves an instant by whole calendar months. */
export interface ShiftUtcMonthsParams {
  readonly instant: Date;
  readonly months: number;
}

/**
 * Keeps the UTC day of month and time; `null` when the target month has no such day, so a series
 * on the 31st skips short months instead of moving.
 */
export const shiftUtcMonths = ({ instant, months }: ShiftUtcMonthsParams): Date | null => {
  const shifted = new Date(
    Date.UTC(
      instant.getUTCFullYear(),
      instant.getUTCMonth() + months,
      instant.getUTCDate(),
      instant.getUTCHours(),
      instant.getUTCMinutes(),
      instant.getUTCSeconds(),
      instant.getUTCMilliseconds(),
    ),
  );
  return shifted.getUTCDate() === instant.getUTCDate() ? shifted : null;
};
