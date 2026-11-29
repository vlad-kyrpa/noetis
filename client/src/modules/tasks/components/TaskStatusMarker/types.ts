import type { LucideIcon } from 'lucide-react';
import type { TextTone } from 'myralios-ui';
import type { TaskStatus } from '../../types';

// How one status reads: an icon and colour for the eye and a label for assistive technology.
export interface TaskStatusDefinition {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly tone: TextTone;
}

export interface TaskStatusMarkerProps {
  // Also renders the label next to the icon, e.g. in the details panel.
  readonly isLabelShown: boolean;
  // `false` inherits the surrounding colour, e.g. on a selected (primary) button.
  readonly isToned: boolean;
  readonly status: TaskStatus;
}
