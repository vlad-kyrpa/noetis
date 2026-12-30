import {
  Alert,
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Container,
  ContainerSize,
  Heading,
  Space,
  Stack,
  Tone,
} from 'myralios-ui';
import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';
import { LoadState } from '../../../common/load-state/types';
import { readReturnTo } from '../../../common/navigation/return-to';
import { useRegional } from '../../../common/regional/useRegional';
import { routes } from '../../../routes';
import { EventEditor } from '../components/EventEditor/EventEditor';
import { useEvent } from '../hooks/useEvent';
import type { SavedEvent } from '../types';
import { createSavedEventPath } from '../views/calendar-url';
import type { EventDetailsStatusProps } from './types';

const PANEL_HEADING_ID = 'event-details-title';
const MISSING_EVENT_ID = '';
const EDIT_TITLE = 'Edit event';
const LOADING_TITLE = 'Loading event…';
const MISSING_TITLE = 'Event not found';
const FAILED_TITLE = 'Event';
const FAILURE_MESSAGE = 'Could not load the event.';
const MISSING_MESSAGE = 'This event does not exist or was deleted.';

// Names the panel while there is no event to edit.
const resolveStatusTitle = ({ isMissing, state }: EventDetailsStatusProps): string => {
  if (isMissing) {
    return MISSING_TITLE;
  }

  return state === LoadState.Failed ? FAILED_TITLE : LOADING_TITLE;
};

// The panel without an event: a not-found note, a retry, or nothing while loading.
function EventDetailsStatus(statusProps: EventDetailsStatusProps): ReactElement {
  const { backTo, isMissing, reload, state } = statusProps;
  const hasFailed = !isMissing && state === LoadState.Failed;
  const title = resolveStatusTitle(statusProps);

  return (
    <>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>{title}</Heading.H3>}
      />
      {isMissing && <PanelPlaceholder>{MISSING_MESSAGE}</PanelPlaceholder>}
      {hasFailed && (
        <Stack p={Space.S4}>
          <Alert
            action={
              <Button onClick={reload} variant={ButtonVariant.Secondary}>
                Retry
              </Button>
            }
            tone={Tone.Danger}
          >
            {FAILURE_MESSAGE}
          </Alert>
        </Stack>
      )}
    </>
  );
}

/**
 * `/calendar/events/:eventId`. A save or delete returns to the list, because a series change
 * can replace the event's id.
 */
export function EventDetailsPage(): ReactElement {
  const { eventId = MISSING_EVENT_ID } = useParams();
  const { state: navigationState } = useLocation();
  const navigate = useNavigate();
  const { settings } = useRegional();
  const { isMissing, record, reload, state } = useEvent(eventId);
  const returnTo = readReturnTo(navigationState);
  const backTo = returnTo ?? routes.calendar.root;
  const editorKey = record === null ? null : `${record.id}:${record.updatedAt}`;

  const showSavedEvent = useCallback(
    ({ startsAt }: SavedEvent): void => {
      const { timeZone } = settings;

      void navigate(createSavedEventPath({ returnTo, startsAt, timeZone }), { replace: true });
    },
    [navigate, returnTo, settings],
  );

  const leaveRemovedEvent = useCallback((): void => {
    void navigate(backTo, { replace: true });
  }, [backTo, navigate]);

  return (
    <Container px={Space.S0} size={ContainerSize.Md}>
      <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
        {record === null ? (
          <EventDetailsStatus backTo={backTo} isMissing={isMissing} reload={reload} state={state} />
        ) : (
          <>
            <PanelHeader
              actions={null}
              backTo={backTo}
              search={null}
              title={<Heading.H3 id={PANEL_HEADING_ID}>{EDIT_TITLE}</Heading.H3>}
            />
            <EventEditor
              event={record}
              key={editorKey}
              onRemoved={leaveRemovedEvent}
              onSaved={showSavedEvent}
            />
          </>
        )}
      </Box>
    </Container>
  );
}
