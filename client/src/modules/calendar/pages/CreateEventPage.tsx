import {
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Container,
  ContainerSize,
  Heading,
  Inline,
  Justify,
  Space,
  Stack,
} from 'myralios-ui';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { readReturnTo } from '../../../common/navigation/return-to';
import { useRegional } from '../../../common/regional/useRegional';
import { routes } from '../../../routes';
import { EventForm } from '../components/EventForm/EventForm';
import { useCreateEventForm } from '../hooks/useCreateEventForm';
import type { SavedEvent } from '../types';
import { createSavedEventPath, resolveNewEventDefaults } from '../views/calendar-url';
import { createNewEventDraft } from '../views/event-draft';

const PANEL_HEADING_ID = 'create-event-title';

/** `/calendar/new`, opened by +; it prefills from the list it was opened on. */
export function CreateEventPage(): ReactElement {
  const { state: navigationState } = useLocation();
  const navigate = useNavigate();
  const { clock, settings } = useRegional();
  const returnTo = readReturnTo(navigationState);

  const [defaults] = useState(() =>
    createNewEventDraft(
      resolveNewEventDefaults({
        firstDayOfWeek: settings.firstDayOfWeek,
        returnTo,
        today: clock.today(),
      }),
    ),
  );

  const cancelCreate = useCallback((): void => {
    void navigate(returnTo ?? routes.calendar.root);
  }, [navigate, returnTo]);

  const showCreatedEvent = useCallback(
    ({ startsAt }: SavedEvent): void => {
      const { timeZone } = settings;

      void navigate(createSavedEventPath({ returnTo, startsAt, timeZone }), { replace: true });
    },
    [navigate, returnTo, settings],
  );

  const form = useCreateEventForm({ defaults, onCreated: showCreatedEvent });
  const submitLabel = form.isBusy ? 'Creating…' : 'Create event';
  const actions = (
    <Inline gap={Space.S3} justify={Justify.End}>
      <Button disabled={form.isBusy} onClick={cancelCreate} variant={ButtonVariant.Secondary}>
        Cancel
      </Button>
      <Button disabled={form.isBusy} type="submit">
        {submitLabel}
      </Button>
    </Inline>
  );

  return (
    <Container px={Space.S0} size={ContainerSize.Md}>
      <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
        <PanelHeader
          actions={null}
          backTo={null}
          search={null}
          title={<Heading.H3 id={PANEL_HEADING_ID}>Create event</Heading.H3>}
        />
        <Stack p={Space.S4}>
          <EventForm actions={actions} form={form} onSubmit={() => void form.submit()} />
        </Stack>
      </Box>
    </Container>
  );
}
