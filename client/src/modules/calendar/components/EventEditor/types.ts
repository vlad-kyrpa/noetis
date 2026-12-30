import type { CalendarEvent, SavedEvent } from '../../types';

/** The saved event to edit and where a finished change leads. */
export interface EventEditorProps {
  readonly event: CalendarEvent;
  readonly onRemoved: () => void;
  readonly onSaved: (saved: SavedEvent) => void;
}
