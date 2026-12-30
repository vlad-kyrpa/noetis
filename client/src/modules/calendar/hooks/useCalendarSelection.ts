import { useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { PeriodDirection } from '../../../common/regional/types';
import { useRegional } from '../../../common/regional/useRegional';
import type { CalendarPeriodKind, CalendarSelectionModel } from '../types';
import { shiftCalendarPeriod } from '../views/calendar-periods';
import {
  createCalendarPath,
  DATE_PARAM,
  readCalendarSelection,
  TAGS_PARAM,
} from '../views/calendar-url';
import { toggleTagLabel } from '../views/tag-filter';

/**
 * The period and tags the URL selects, and the moves that write a new URL, so browser back
 * works.
 */
export function useCalendarSelection(kind: CalendarPeriodKind): CalendarSelectionModel {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clock, settings } = useRegional();
  const today = clock.today();
  const dateParam = searchParams.get(DATE_PARAM);
  const tagsParam = searchParams.get(TAGS_PARAM);

  const selection = useMemo(
    () =>
      readCalendarSelection({
        dateParam,
        firstDayOfWeek: settings.firstDayOfWeek,
        kind,
        tagsParam,
        today,
      }),
    [dateParam, kind, settings.firstDayOfWeek, tagsParam, today],
  );

  const step = useCallback(
    (direction: PeriodDirection): void => {
      const { anchor } = shiftCalendarPeriod({ direction, period: selection.period });

      void navigate(createCalendarPath({ date: anchor, kind, tags: selection.tags }));
    },
    [kind, navigate, selection],
  );

  const toggleTag = useCallback(
    (label: string): void => {
      const tags = toggleTagLabel({ label, tags: selection.tags });

      void navigate(createCalendarPath({ date: selection.date, kind, tags }));
    },
    [kind, navigate, selection],
  );

  const showPeriodKind = useCallback(
    (nextKind: CalendarPeriodKind): void => {
      const { date, tags } = selection;

      void navigate(createCalendarPath({ date, kind: nextKind, tags }));
    },
    [navigate, selection],
  );

  return { ...selection, showPeriodKind, step, toggleTag };
}
