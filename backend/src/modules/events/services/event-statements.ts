import { and, eq, exists, isNull, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { eventTags, eventTemplateTags, eventTemplates, events } from '../../../database/schema';
import type { Database } from '../../Database';
import type { EventDetails, StoredEvent, StoredEventTemplate } from '../types';

/** Identifies a series as it was read. */
export type TemplateVersion = Pick<StoredEventTemplate, 'id' | 'userId' | 'revision'>;

/** Matches a series only while nothing has written to it since it was read. */
export const createCurrentTemplateCondition = ({ id, userId, revision }: TemplateVersion): SQL =>
  sql`${eventTemplates.id} = ${id} and ${eventTemplates.userId} = ${userId} and ${eventTemplates.revision} = ${revision}`;

/** Holds the database a guard is built with and the series version it protects. */
export interface TemplateGuardParams {
  readonly database: Database;
  readonly template: TemplateVersion;
}

/**
 * Turns every other statement of a series write into a no-op when the series is stale, because an
 * update matching no row does not roll back its batch.
 */
export const createCurrentTemplateGuard = ({ database, template }: TemplateGuardParams): SQL =>
  exists(
    database
      .select({ id: eventTemplates.id })
      .from(eventTemplates)
      .where(createCurrentTemplateCondition(template)),
  );

/** Matches an event only while it still does not belong to a series. */
export const createOneTimeEventCondition = ({
  id,
  userId,
}: Pick<StoredEvent, 'id' | 'userId'>): SQL | undefined =>
  and(eq(events.id, id), eq(events.userId, userId), isNull(events.templateId));

/** Describes a tag set to attach to one record, optionally only while a guard holds. */
export interface LinkTagsParams {
  readonly database: Database;
  readonly recordId: string;
  readonly tagIds: readonly string[];
  readonly guard?: SQL;
}

/** Attaches tags to a stored event; one JSON parameter keeps any tag count within D1's limit. */
export const createLinkEventTagsStatement = ({
  database,
  recordId,
  tagIds,
  guard,
}: LinkTagsParams) =>
  database.insert(eventTags).select(
    sql`select ${events.id}, tag.value from ${events}, json_each(${JSON.stringify(tagIds)}) as tag
      where ${events.id} = ${recordId} and ${guard ?? sql`true`}`,
  );

/** Attaches tags to a stored series; inserts nothing when the series itself was not inserted. */
export const createLinkTemplateTagsStatement = ({ database, recordId, tagIds }: LinkTagsParams) =>
  database.insert(eventTemplateTags).select(
    sql`select ${eventTemplates.id}, tag.value
      from ${eventTemplates}, json_each(${JSON.stringify(tagIds)}) as tag
      where ${eventTemplates.id} = ${recordId}`,
  );

/** Describes a series to store, optionally only while a guard holds. */
export interface InsertTemplateParams {
  readonly database: Database;
  readonly template: Omit<StoredEventTemplate, 'revision' | 'generatedUntil'>;
  readonly guard?: SQL;
}

/**
 * Stores a new series with no days created yet. The selected values follow the column order of the
 * table, which Drizzle names in the insert.
 */
export const createInsertTemplateStatement = ({
  database,
  template,
  guard,
}: InsertTemplateParams) =>
  database.insert(eventTemplates).select(
    sql`select ${template.id}, ${template.userId}, ${template.title}, ${template.description},
        ${template.startsAt.getTime()}, ${template.endsAt.getTime()}, ${template.frequency},
        ${template.repeatUntil?.getTime() ?? null}, ${template.startsAt.getTime()}, 0,
        ${template.createdAt.getTime()}, ${template.updatedAt.getTime()}
      where ${guard ?? sql`true`}`,
  );

/** Picks the columns a single day can change. */
export const createDayColumns = ({
  title,
  description,
  startsAt,
  endsAt,
}: EventDetails): Pick<StoredEvent, 'title' | 'description' | 'startsAt' | 'endsAt'> => ({
  title,
  description,
  startsAt,
  endsAt,
});
