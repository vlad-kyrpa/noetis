import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { QueryLoadState } from '../../../common/load-state/types';
import { useQueryLoad } from '../../../common/load-state/useQueryLoad';
import { eventsClientModule } from '../api/events-client';
import type { CalendarEvent, EventListQuery } from '../types';

const NO_EVENTS: readonly CalendarEvent[] = [];
const NO_SUBMISSION = 0;

/**
 * Loads the events of one range. Callers memoize the query.
 * Side effects: requests events whenever the query or a reload changes.
 */
export function useEventList(query: EventListQuery): QueryLoadState<readonly CalendarEvent[]> {
  const eventsClient = useModuleClient(eventsClientModule);

  return useQueryLoad({
    emptyValue: NO_EVENTS,
    load: eventsClient.list,
    query,
    submission: NO_SUBMISSION,
  });
}
