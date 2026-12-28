import { CacheKey } from '../../../common/api/types';
import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import { VIEW_CHANGE_CACHE_KEYS } from '../../../common/http-cache/cache-key-groups';
import { fail } from '../../../common/result/result';
import type { ViewsClient } from '../types';
import { decodeRemovedViewIds, decodeView, decodeViewList } from './decoders';
import { toDeleteViewFailure } from './delete-view-failure';
import { toSaveViewFailure } from './save-view-failure';
import { validateRemoveViews, validateViewInput } from './validators';

const VIEWS_MODULE_PATH = '/views';
const VIEWS_ROOT = '';

// Binds the saved-view endpoints shared by every area to a pre-authorised backend client.
const createViewsClient = (client: BackendClient): ViewsClient => ({
  create: async (input) => {
    const createResult = await client.post({
      body: input,
      clearCacheKeys: [CacheKey.Views],
      decode: decodeView,
      path: VIEWS_ROOT,
      validator: validateViewInput,
    });

    return createResult.ok ? createResult : fail(toSaveViewFailure(createResult.error));
  },
  // Reads the saved views of one area.
  list: ({ type }) =>
    client.get({
      cacheKey: CacheKey.Views,
      decode: decodeViewList,
      path: VIEWS_ROOT,
      query: { type },
    }),
  // Deletes views, then drops every list that may have been filtered by them.
  remove: async (ids) => {
    const removeResult = await client.delete({
      body: { ids },
      clearCacheKeys: VIEW_CHANGE_CACHE_KEYS,
      decode: decodeRemovedViewIds,
      path: VIEWS_ROOT,
      validator: validateRemoveViews,
    });

    return removeResult.ok ? removeResult : fail(toDeleteViewFailure(removeResult.error));
  },
  // Replaces a view, then drops every list that may have been filtered by it.
  update: async ({ id, input }) => {
    const updateResult = await client.put({
      body: input,
      clearCacheKeys: VIEW_CHANGE_CACHE_KEYS,
      decode: decodeView,
      path: encodeURIComponent(id),
      validator: validateViewInput,
    });

    return updateResult.ok ? updateResult : fail(toSaveViewFailure(updateResult.error));
  },
});

// Use with `useModuleClient(viewsClientModule)` inside components and hooks.
export const viewsClientModule: ModuleClientDefinition<ViewsClient> = {
  create: createViewsClient,
  modulePath: VIEWS_MODULE_PATH,
};
