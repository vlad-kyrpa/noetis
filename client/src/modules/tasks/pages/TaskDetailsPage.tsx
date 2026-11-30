import {
  Alert,
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Heading,
  Space,
  Stack,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { readReturnTo } from '../../../common/navigation/return-to';
import { routes } from '../../../routes';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { TaskEditor } from '../components/TaskEditor/TaskEditor';
import { useTask } from '../hooks/useTask';
import { LoadState } from '../../../common/load-state/types';
import type { TaskDetailsState } from '../types';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';

const PANEL_HEADING_ID = 'task-details-title';
const PANEL_LABEL = 'Task details';
// Only mounted under `:taskId`, so a missing param means the route table is broken.
const MISSING_TASK_ID = '';
const LOADING_TITLE = 'Loading task…';
const MISSING_TITLE = 'Task not found';
const FAILED_TITLE = 'Task';
const FAILURE_MESSAGE = 'Could not load the task.';
const MISSING_MESSAGE = 'This task does not exist or was deleted.';

interface TaskDetailsStatusProps extends TaskDetailsState {
  readonly backTo: string;
}

// Names the panel while there is no task to edit: loading, not found, or failed.
const resolveStatusTitle = ({ isMissing, state }: TaskDetailsState): string => {
  if (isMissing) {
    return MISSING_TITLE;
  }

  return state === LoadState.Failed ? FAILED_TITLE : LOADING_TITLE;
};

// The panel without a task: a header with back, then a not-found note, a retry, or nothing
// while loading.
function TaskDetailsStatus({ backTo, ...taskDetails }: TaskDetailsStatusProps): ReactElement {
  const { isMissing, reload, state } = taskDetails;
  const hasFailed = !isMissing && state === LoadState.Failed;

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>{resolveStatusTitle(taskDetails)}</Heading.H3>}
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
    </Box>
  );
}

/**
 * One task as an always-editable, full-width page, opened from a list row. Back returns to that
 * list (kept in navigation state, including its `?date=`), or to `/tasks` when opened directly.
 * A save swaps in the returned task; keying the editor on `updatedAt` re-seeds its fields.
 */
export function TaskDetailsPage(): ReactElement {
  const { taskId = MISSING_TASK_ID } = useParams();
  const { state: navigationState } = useLocation();
  const taskDetails = useTask(taskId);
  const backTo = readReturnTo(navigationState) ?? routes.tasks.root;

  if (taskDetails.task === null) {
    return <TaskDetailsStatus backTo={backTo} {...taskDetails} />;
  }

  return (
    <Box aria-label={PANEL_LABEL} as="section" bordered surface={BoxSurface.Muted}>
      <TaskEditor
        backTo={backTo}
        key={`${taskDetails.task.id}:${taskDetails.task.updatedAt}`}
        onSaved={taskDetails.replaceTask}
        task={taskDetails.task}
      />
    </Box>
  );
}
