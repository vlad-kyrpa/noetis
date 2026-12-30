import { and, eq, inArray } from 'drizzle-orm';
import { tags, viewTags, views } from '../../../database/schema';
import type { Database } from '../../Database';
import type { ViewType } from '../../views/types';
import { failure, success } from '../../common/utils/result';
import type { Result } from '../../common/utils/result';

const UNKNOWN_VIEW_ERROR = 'View not found';
const UNKNOWN_TAG_ERROR = 'Tag not found';

export type RequiredTagIdsResult = Result<readonly string[]>;

/** Looks up the tag ids of an owned view of one type; fails when unknown, foreign or another type. */
const findViewTagIds = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly viewId: string | undefined;
  readonly viewType: ViewType;
}): Promise<RequiredTagIdsResult> => {
  const { database, userId, viewId, viewType } = params;
  if (viewId === undefined) return success([]);
  const view = await database
    .select({ id: views.id })
    .from(views)
    .where(and(eq(views.id, viewId), eq(views.userId, userId), eq(views.type, viewType)))
    .get();
  if (view === undefined) return failure(UNKNOWN_VIEW_ERROR);
  const linked = await database
    .select({ id: viewTags.tagId })
    .from(viewTags)
    .where(eq(viewTags.viewId, viewId));
  return success(linked.map((tag) => tag.id));
};

/** Resolves full, lower-cased labels to owned tag ids; fails if any label is unknown. */
export const findLabelTagIds = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly labels: readonly string[] | undefined;
}): Promise<RequiredTagIdsResult> => {
  const { database, labels, userId } = params;
  if (labels === undefined || labels.length === 0) return success([]);
  const found = await database
    .select({ id: tags.id })
    .from(tags)
    .where(and(eq(tags.userId, userId), inArray(tags.label, [...labels])));
  return found.length === labels.length
    ? success(found.map((tag) => tag.id))
    : failure(UNKNOWN_TAG_ERROR);
};

/**
 * Unions every tag requirement of a list query (a saved view, labels, raw tag ids) so each tagged
 * module filters the same way; any unmatched requirement fails the whole.
 */
export const resolveRequiredTagIds = async (params: {
  readonly database: Database;
  readonly directTagIds: readonly string[];
  readonly labels: readonly string[] | undefined;
  readonly userId: string;
  readonly viewId: string | undefined;
  readonly viewType: ViewType;
}): Promise<RequiredTagIdsResult> => {
  const { database, directTagIds, labels, userId, viewId, viewType } = params;
  const [viewTagIds, labelTagIds] = await Promise.all([
    findViewTagIds({ database, userId, viewId, viewType }),
    findLabelTagIds({ database, userId, labels }),
  ]);
  if (!viewTagIds.ok) return viewTagIds;
  if (!labelTagIds.ok) return labelTagIds;
  return success([...new Set([...directTagIds, ...viewTagIds.value, ...labelTagIds.value])]);
};
