import { Box, BoxSurface, Container, ContainerSize, Space, Stack } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { AreaPageHeader } from '../../../common/components/AreaPageHeader/AreaPageHeader';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PeriodStepper } from '../../../common/components/PeriodStepper/PeriodStepper';
import { useRegional } from '../../../common/regional/useRegional';
import { EventList } from '../components/EventList/EventList';
import { PeriodKindSwitch } from '../components/PeriodKindSwitch/PeriodKindSwitch';
import { TagFilter } from '../components/TagFilter/TagFilter';
import { useCalendarSelection } from '../hooks/useCalendarSelection';
import { useEventList } from '../hooks/useEventList';
import { useTagLabels } from '../hooks/useTagLabels';
import {
  CALENDAR_PERIOD_DEFINITIONS,
  formatCalendarPeriodTitle,
  listPeriodDays,
  toEventListQuery,
} from '../views/calendar-periods';
import { groupEventsByDay } from '../views/group-events-by-day';
import { listFilterTags } from '../views/tag-filter';
import type { CalendarPageProps } from './types';

const PAGE_TITLE_ID = 'calendar-page-title';
const PERIOD_HEADING_ID = 'calendar-period-title';

/** `/calendar/week` and `/calendar/month`: the period's days with their events. */
export function CalendarPage({ kind }: CalendarPageProps): ReactElement {
  const { period, showPeriodKind, step, tags, toggleTag } = useCalendarSelection(kind);
  const { locale, timeZone } = useRegional().settings;
  const query = useMemo(
    () => toEventListQuery({ period, tags, timeZone }),
    [period, tags, timeZone],
  );
  const eventList = useEventList(query);
  const tagLabels = useTagLabels();
  const days = useMemo(
    () =>
      groupEventsByDay({
        days: listPeriodDays(period),
        events: eventList.value,
        locale,
        timeZone,
      }),
    [eventList.value, locale, period, timeZone],
  );
  const { nextLabel, previousLabel } = CALENDAR_PERIOD_DEFINITIONS[period.kind];
  const periodTitle = formatCalendarPeriodTitle({ locale, period });
  const tagOptions = listFilterTags({ available: tagLabels.value, selected: tags });
  const stepper = (
    <PeriodStepper
      headingId={PERIOD_HEADING_ID}
      nextLabel={nextLabel}
      onStep={step}
      previousLabel={previousLabel}
      title={periodTitle}
    />
  );

  return (
    <Container aria-labelledby={PAGE_TITLE_ID} as="section" px={Space.S0} size={ContainerSize.Lg}>
      <Stack>
        <AreaPageHeader aside={null} headingId={PAGE_TITLE_ID} title="Calendar" />
        <PeriodKindSwitch kind={kind} onSelect={showPeriodKind} />
        <TagFilter
          onRetry={tagLabels.reload}
          onToggle={toggleTag}
          options={tagOptions}
          selected={tags}
          state={tagLabels.state}
        />
        <Box aria-labelledby={PERIOD_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
          <PanelHeader actions={null} backTo={null} search={null} title={stepper} />
          <EventList days={days} onRetry={eventList.reload} state={eventList.state} />
        </Box>
      </Stack>
    </Container>
  );
}
