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
import { createReturnToState } from '../../../../common/navigation/return-to';
import { formatIsoDate } from '../../../../common/regional/format-date';
import { useRegional } from '../../../../common/regional/useRegional';
import { LoadState } from '../../../../common/load-state/types';
import { createTaskDetailsPath } from '../../views/view-path';
import { TaskStatusMarker } from '../TaskStatusMarker/TaskStatusMarker';
import type { DayGroupsProps, TaskListProps, TaskRowProps, TaskRowsProps } from './types';
import './TaskList.css';

const LOADING_MESSAGE = 'Loading tasks…';
const FAILURE_MESSAGE = 'Could not load tasks.';
const EMPTY_DAY_MARKER = '—';

// One task row linking to its details: status marker, title, tags and (unless redundant) the
// due date. The link carries the current list URL so the details panel can return to it.
function TaskRow({ isDueDateShown, task }: TaskRowProps): ReactElement {
  const { settings } = useRegional();
  const { pathname, search } = useLocation();
  const dueLabel =
    task.dueTo === null ? null : formatIsoDate({ date: task.dueTo, locale: settings.locale });
  const isDueLabelShown = isDueDateShown && dueLabel !== null;

  return (
    <li className="task-row" data-status={task.status}>
      <NavLink
        className="task-row-link"
        state={createReturnToState(`${pathname}${search}`)}
        to={createTaskDetailsPath(task.id)}
      >
        <TaskStatusMarker isLabelShown={false} isToned status={task.status} />
        <Text as="span" className="task-row-title">
          {task.title}
        </Text>
        <TagChips tags={task.tags} />
        {isDueLabelShown && (
          <Text
            as="time"
            dateTime={task.dueTo ?? undefined}
            size={TextSize.Sm}
            tone={TextTone.Muted}
          >
            {dueLabel}
          </Text>
        )}
      </NavLink>
    </li>
  );
}

// A flat list of task rows.
function TaskRows({ isDueDateShown, tasks }: TaskRowsProps): ReactElement {
  return (
    <ul className="task-rows">
      {tasks.map((task) => (
        <TaskRow isDueDateShown={isDueDateShown} key={task.id} task={task} />
      ))}
    </ul>
  );
}

// The Week view: one section per day in regional order; empty days show a muted dash.
function DayGroups({ dayGroups }: DayGroupsProps): ReactElement {
  return (
    <div className="task-day-groups">
      {dayGroups.map((group) => (
        <section aria-label={group.label} className="task-day-group" key={group.date}>
          <Heading.H4
            className="task-day-heading"
            size={TextSize.Sm}
            tone={TextTone.Muted}
            weight={FontWeight.Medium}
          >
            {group.label}
          </Heading.H4>
          {group.tasks.length === 0 ? (
            <Text className="task-day-empty" tone={TextTone.Muted}>
              {EMPTY_DAY_MARKER}
            </Text>
          ) : (
            <TaskRows isDueDateShown={false} tasks={group.tasks} />
          )}
        </section>
      ))}
    </div>
  );
}

/**
 * Renders a task list's loading, failure and empty states, or its rows (grouped by day for Week).
 * While reloading, the previous rows stay visible and are marked busy.
 */
export function TaskList({
  dayGroups,
  emptyMessage,
  isDueDateShown,
  onRetry,
  state,
  tasks,
}: TaskListProps): ReactElement {
  if (state === LoadState.Failed) {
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

  const isLoading = state === LoadState.Loading;

  if (isLoading && tasks.length === 0) {
    return (
      <Stack p={Space.S4}>
        <Alert tone={Tone.Info}>{LOADING_MESSAGE}</Alert>
      </Stack>
    );
  }

  if (tasks.length === 0 && dayGroups === null) {
    return (
      <Stack p={Space.S4}>
        <Text tone={TextTone.Muted}>{emptyMessage}</Text>
      </Stack>
    );
  }

  return (
    <div aria-busy={isLoading} className="task-list">
      {dayGroups === null ? (
        <TaskRows isDueDateShown={isDueDateShown} tasks={tasks} />
      ) : (
        <DayGroups dayGroups={dayGroups} />
      )}
    </div>
  );
}
