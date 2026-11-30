import { and, eq, inArray } from 'drizzle-orm';
import { tags, viewTags, views } from '../../../database/schema';
import type { Database } from '../../Database';
import type { ViewType } from '../../views/types';

/** Tag ids a record must all carry; `null` means a requested tag or view cannot match anything. */
export type RequiredTagIds = readonly string[] | null;

/** Looks up the tag ids of an owned view of one type, or `null` when unknown, foreign or another type. */
const findViewTagIds = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly viewId: string | undefined;
  readonly viewType: ViewType;
}): Promise<RequiredTagIds> => {
  const { database, userId, viewId, viewType } = params;
  if (viewId === undefined) return [];
  const view = await database
    .select({ id: views.id })
    .from(views)
    .where(and(eq(views.id, viewId), eq(views.userId, userId), eq(views.type, viewType)))
    .get();
  if (view === undefined) return null;
  const linked = await database
    .select({ id: viewTags.tagId })
    .from(viewTags)
    .where(eq(viewTags.viewId, viewId));
  return linked.map((tag) => tag.id);
};

/** Resolves full, lower-cased labels to owned tag ids, or `null` if any label is unknown. */
const findLabelTagIds = async (params: {
  readonly database: Database;
  readonly userId: string;
  readonly labels: readonly string[] | undefined;
}): Promise<RequiredTagIds> => {
  const { database, labels, userId } = params;
  if (labels === undefined || labels.length === 0) return [];
  const found = await database
    .select({ id: tags.id })
    .from(tags)
    .where(and(eq(tags.userId, userId), inArray(tags.label, [...labels])));
  return found.length === labels.length ? found.map((tag) => tag.id) : null;
};

/**
 * Unions every tag requirement of a list query (a saved view, labels, raw tag ids) so each tagged
 * module filters the same way; any unmatched requirement yields `null`.
 */
export const resolveRequiredTagIds = async (params: {
  readonly database: Database;
  readonly directTagIds: readonly string[];
  readonly labels: readonly string[] | undefined;
  readonly userId: string;
  readonly viewId: string | undefined;
  readonly viewType: ViewType;
}): Promise<RequiredTagIds> => {
  const { database, directTagIds, labels, userId, viewId, viewType } = params;
  const requirements = await Promise.all([
    findViewTagIds({ database, userId, viewId, viewType }),
    findLabelTagIds({ database, userId, labels }),
  ]);
  return requirements.some((requirement) => requirement === null)
    ? null
    : [...new Set([...directTagIds, ...requirements.flatMap((requirement) => requirement ?? [])])];
};
