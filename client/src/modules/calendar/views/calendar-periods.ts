import { addDays, countDaysBetween, toUtcMidnight } from '../../../common/regional/iso-date';
import { MONTH_PERIOD_DEFINITION, WEEK_PERIOD_DEFINITION } from '../../../common/regional/periods';
import type { CalendarPeriodDefinition, IsoDate } from '../../../common/regional/types';
import { startOfZonedDay } from '../../../common/regional/zoned-time';
import { CalendarPeriodKind } from '../types';
import type {
  CalendarPeriod,
  EventListQuery,
  EventListQueryParams,
  FormatPeriodTitleParams,
  ShiftCalendarPeriodParams,
} from '../types';

// Days are UTC midnights, so titles are formatted in UTC to show the same day.
const TITLE_TIME_ZONE = 'UTC';
const ONE_PERIOD = 1;

export const CALENDAR_PERIOD_DEFINITIONS: Readonly<
  Record<CalendarPeriodKind, CalendarPeriodDefinition>
> = {
  [CalendarPeriodKind.Week]: WEEK_PERIOD_DEFINITION,
  [CalendarPeriodKind.Month]: MONTH_PERIOD_DEFINITION,
};

// The first day of the period following this one.
const resolveNextAnchor = ({ anchor, kind }: CalendarPeriod): IsoDate =>
  CALENDAR_PERIOD_DEFINITIONS[kind].step({ anchor, steps: ONE_PERIOD });

/** Every day of a period in order, so empty days are listed too. */
export const listPeriodDays = (period: CalendarPeriod): readonly IsoDate[] => {
  const lastDay = addDays({ date: resolveNextAnchor(period), days: -1 });
  const dayCount = countDaysBetween({ from: period.anchor, until: lastDay });

  return Array.from({ length: dayCount }, (_, offset) =>
    addDays({ date: period.anchor, days: offset }),
  );
};

/** Moves a period one step back or forward. */
export const shiftCalendarPeriod = ({
  direction,
  period,
}: ShiftCalendarPeriodParams): CalendarPeriod => ({
  anchor: CALENDAR_PERIOD_DEFINITIONS[period.kind].step({
    anchor: period.anchor,
    steps: direction,
  }),
  kind: period.kind,
});

/** The instants a period covers in the regional time zone; `to` is where the next one starts. */
export const toEventListQuery = ({
  period,
  tags,
  timeZone,
}: EventListQueryParams): EventListQuery => ({
  from: startOfZonedDay({ date: period.anchor, timeZone }).toISOString(),
  tags,
  to: startOfZonedDay({ date: resolveNextAnchor(period), timeZone }).toISOString(),
});

/** Formats the period header: "2 – 8 Nov 2026" or "November 2026". */
export const formatCalendarPeriodTitle = ({ locale, period }: FormatPeriodTitleParams): string => {
  const { titleFormat } = CALENDAR_PERIOD_DEFINITIONS[period.kind];
  const formatter = new Intl.DateTimeFormat(locale, { ...titleFormat, timeZone: TITLE_TIME_ZONE });
  const lastDay = addDays({ date: resolveNextAnchor(period), days: -1 });

  return formatter.formatRange(toUtcMidnight(period.anchor), toUtcMidnight(lastDay));
};
