import type { BackendClient, ModuleClientDefinition } from '../../../common/backend-client/types';
import type { TagLabelsClient } from '../types';
import { decodeTagLabels } from './decoders';

const TAGS_MODULE_PATH = '/tags';
const TAGS_ROOT = '';

// Reads the user's tags uncached, because saving any kind of record can create tags.
const createTagLabelsClient = (client: BackendClient): TagLabelsClient => ({
  list: () => client.get({ decode: decodeTagLabels, path: TAGS_ROOT }),
});

export const tagLabelsClientModule: ModuleClientDefinition<TagLabelsClient> = {
  create: createTagLabelsClient,
  modulePath: TAGS_MODULE_PATH,
};
