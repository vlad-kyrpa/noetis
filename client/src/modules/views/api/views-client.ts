import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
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
      decode: decodeView,
      path: VIEWS_ROOT,
      validator: validateViewInput,
    });

    return createResult.ok ? createResult : fail(toSaveViewFailure(createResult.error));
  },
  list: ({ type }) => client.get({ decode: decodeViewList, path: VIEWS_ROOT, query: { type } }),
  remove: async (ids) => {
    const removeResult = await client.delete({
      body: { ids },
      decode: decodeRemovedViewIds,
      path: VIEWS_ROOT,
      validator: validateRemoveViews,
    });

    return removeResult.ok ? removeResult : fail(toDeleteViewFailure(removeResult.error));
  },
  update: async ({ id, input }) => {
    const updateResult = await client.put({
      body: input,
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
