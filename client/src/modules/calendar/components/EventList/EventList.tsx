import {
  Alert,
  Button,
  ButtonVariant,
  FontWeight,
  Heading,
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
import { useRegional } from '../../../../common/regional/useRegional';
import { createEventDetailsPath } from '../../views/calendar-url';
import { formatEventTime } from '../../views/group-events-by-day';
import type { EventDaySectionProps, EventListProps, EventRowProps } from './types';
import './EventList.css';

const LOADING_MESSAGE = 'Loading events…';
const FAILURE_MESSAGE = 'Could not load events.';
const EMPTY_DAY_MARKER = '—';

// One event linking to its details; the link carries the list URL to return to.
function EventRow({ event }: EventRowProps): ReactElement {
  const { settings } = useRegional();
  const { locale, timeZone } = settings;
  const { pathname, search } = useLocation();
  const { endsAt, id, startsAt, tags, title } = event;
  const time = formatEventTime({ endsAt, locale, startsAt, timeZone });
  const returnState = createReturnToState(`${pathname}${search}`);
  const detailsPath = createEventDetailsPath(id);

  return (
    <li className="event-row">
      <NavLink className="event-row-link" state={returnState} to={detailsPath}>
        <Text as="time" dateTime={startsAt} size={TextSize.Sm} tone={TextTone.Muted}>
          {time}
        </Text>
        <Text as="span" className="event-row-title">
          {title}
        </Text>
        <TagChips tags={tags} />
      </NavLink>
    </li>
  );
}

// One day with its events; an empty day shows a muted dash.
function EventDaySection({ day }: EventDaySectionProps): ReactElement {
  const { events, label } = day;
  const isEmptyDay = events.length === 0;

  return (
    <section aria-label={label} className="event-day">
      <Heading.H4
        className="event-day-heading"
        size={TextSize.Sm}
        tone={TextTone.Muted}
        weight={FontWeight.Medium}
      >
        {label}
      </Heading.H4>
      {isEmptyDay ? (
        <Text className="event-day-empty" tone={TextTone.Muted}>
          {EMPTY_DAY_MARKER}
        </Text>
      ) : (
        <ul className="event-rows">
          {events.map((event) => (
            <EventRow event={event} key={event.id} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Every day of the period with its events, or why they cannot be shown yet. */
export function EventList({ days, onRetry, state }: EventListProps): ReactElement {
  const hasFailed = state === LoadState.Failed;
  const isLoading = state === LoadState.Loading;
  const hasListedEvents = days.some((day) => day.events.length > 0);
  const isFirstLoad = isLoading && !hasListedEvents;

  if (hasFailed) {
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

  if (isFirstLoad) {
    return (
      <Stack p={Space.S4}>
        <Alert tone={Tone.Info}>{LOADING_MESSAGE}</Alert>
      </Stack>
    );
  }

  return (
    <div aria-busy={isLoading} className="event-list">
      {days.map((day) => (
        <EventDaySection day={day} key={day.date} />
      ))}
    </div>
  );
}
