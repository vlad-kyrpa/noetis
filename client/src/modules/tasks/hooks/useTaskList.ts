import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import type { PagedLoadState } from '../../../common/load-state/types';
import { usePagedLoad } from '../../../common/load-state/usePagedLoad';
import { tasksClientModule } from '../api/tasks-client';
import type { Task, UseTaskListParams } from '../types';

/**
 * Loads the tasks one view or search shows, page by page. Callers memoize the query, so typing
 * elsewhere never refetches; while reloading, the previous tasks stay on screen.
 * Side effects: requests tasks whenever the query, the submission or a reload changes.
 */
export function useTaskList({ query, submission }: UseTaskListParams): PagedLoadState<Task> {
  const tasksClient = useModuleClient(tasksClientModule);

  return usePagedLoad({ load: tasksClient.list, query, submission });
}
