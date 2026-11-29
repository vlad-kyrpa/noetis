import { Circle, CircleCheck, CircleDot } from 'lucide-react';
import { Icon, Inline, Size, Space, Text, TextTone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { TaskStatus } from '../../types';
import type { TaskStatusDefinition, TaskStatusMarkerProps } from './types';

const TASK_STATUS_DEFINITIONS: Readonly<Record<TaskStatus, TaskStatusDefinition>> = {
  [TaskStatus.Undone]: { icon: Circle, label: 'Not started', tone: TextTone.Muted },
  [TaskStatus.InProgress]: { icon: CircleDot, label: 'In progress', tone: TextTone.Warning },
  [TaskStatus.Done]: { icon: CircleCheck, label: 'Done', tone: TextTone.Success },
};

// ○ / ◐ / ● status marker shared by list rows and the details panel; colours follow the status
// unless the marker sits on an accent surface and should take that surface's text colour.
export function TaskStatusMarker({
  isLabelShown,
  isToned,
  status,
}: TaskStatusMarkerProps): ReactElement {
  const { icon: StatusIcon, label, tone } = TASK_STATUS_DEFINITIONS[status];
  const markerTone = isToned ? tone : TextTone.Inherit;
  const iconLabel = isLabelShown ? undefined : label;

  return (
    <Inline as="span" gap={Space.S2} wrap={false}>
      <Icon label={iconLabel} size={Size.Sm} tone={markerTone}>
        <StatusIcon />
      </Icon>
      {isLabelShown && (
        <Text as="span" tone={markerTone}>
          {label}
        </Text>
      )}
    </Inline>
  );
}
