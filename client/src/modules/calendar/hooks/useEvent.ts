import { useCallback } from 'react';
import type { BackendResult } from '../../../common/backend-client/types';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { RecordLoadState } from '../../../common/load-state/types';
import { useRecordLoad } from '../../../common/load-state/useRecordLoad';
import { eventsClientModule } from '../api/events-client';
import type { CalendarEvent, EventId } from '../types';

/**
 * Loads one event for its details page.
 * Side effects: requests the event whenever the id or a reload changes.
 */
export function useEvent(eventId: EventId): RecordLoadState<CalendarEvent> {
  const eventsClient = useModuleClient(eventsClientModule);
  const loadEvent = useCallback(
    (id: EventId): BackendResult<CalendarEvent> => eventsClient.get(id),
    [eventsClient],
  );

  return useRecordLoad({ id: eventId, load: loadEvent });
}
