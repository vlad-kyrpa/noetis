import { CacheKey } from '../../../common/api/types';
import { LINKED_RECORD_CACHE_KEYS } from '../../../common/http-cache/cache-key-groups';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { TasksClient } from '../types';
import { decodeRemovedTaskIds, decodeTask, decodeTaskPage } from './decoders';
import { toTaskHttpQuery } from './task-list-http-query';
import { validateRemoveTasks, validateTaskInput } from './validators';

const TASKS_MODULE_PATH = '/tasks';
const TASKS_ROOT = '';

// Binds task endpoints to a pre-authorised backend client. Modules only describe paths,
// validators and decoders; tokens, refresh, and response parsing live in the backend client.
const createTasksClient = (client: BackendClient): TasksClient => ({
  create: (input) =>
    client.post({
      body: input,
      clearCacheKeys: LINKED_RECORD_CACHE_KEYS,
      decode: decodeTask,
      path: TASKS_ROOT,
      validator: validateTaskInput,
    }),
  // Reads one task for its details page.
  get: (id) =>
    client.get({ cacheKey: CacheKey.Tasks, decode: decodeTask, path: encodeURIComponent(id) }),
  // Reads one page of tasks; the cursor continues a previous page.
  list: ({ cursor, query }) =>
    client.get({
      cacheKey: CacheKey.Tasks,
      decode: decodeTaskPage,
      path: TASKS_ROOT,
      query: { ...toTaskHttpQuery(query), cursor },
    }),
  remove: (ids) =>
    client.delete({
      body: { ids },
      clearCacheKeys: LINKED_RECORD_CACHE_KEYS,
      decode: decodeRemovedTaskIds,
      path: TASKS_ROOT,
      validator: validateRemoveTasks,
    }),
  update: ({ id, input }) =>
    client.put({
      body: input,
      clearCacheKeys: LINKED_RECORD_CACHE_KEYS,
      decode: decodeTask,
      path: encodeURIComponent(id),
      validator: validateTaskInput,
    }),
});

// Use with `useModuleClient(tasksClientModule)` inside components and hooks.
export const tasksClientModule: ModuleClientDefinition<TasksClient> = {
  create: createTasksClient,
  modulePath: TASKS_MODULE_PATH,
};
