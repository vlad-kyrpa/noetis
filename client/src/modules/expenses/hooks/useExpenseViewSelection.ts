import { useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { PeriodDirection } from '../../../common/regional/types';
import { useRegional } from '../../../common/regional/useRegional';
import { ExpenseSelectionKind } from '../types';
import type { ExpenseViewSelectionState } from '../types';
import { PERIOD_DATE_PARAM, createPeriodSearchParams } from '../views/expense-path';
import { resolveExpenseSelection, shiftExpensePeriod } from '../views/periods';

// Only mounted under `views/:viewId`, so a missing param means the route table is broken.
const MISSING_VIEW_ID = '';

/**
 * Reads the open view from the URL (`:viewId` + `?date=`) and regional settings. The URL is the
 * state: `step` writes a new `?date=`, which pushes a history entry so browser back works.
 */
export function useExpenseViewSelection(): ExpenseViewSelectionState {
  const { viewId = MISSING_VIEW_ID } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clock, settings } = useRegional();
  const dateParam = searchParams.get(PERIOD_DATE_PARAM);
  const today = clock.today();
  const { firstDayOfWeek } = settings;

  const selection = useMemo(
    () => resolveExpenseSelection({ dateParam, firstDayOfWeek, today, viewId }),
    [dateParam, firstDayOfWeek, today, viewId],
  );

  const step = useCallback(
    (direction: PeriodDirection): void => {
      if (selection.kind === ExpenseSelectionKind.Period) {
        const { anchor } = shiftExpensePeriod({ direction, period: selection.period });
        setSearchParams(createPeriodSearchParams(anchor));
      }
    },
    [selection, setSearchParams],
  );

  return { selection, step, viewId };
}
