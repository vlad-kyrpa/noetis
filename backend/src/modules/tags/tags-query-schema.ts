import { z } from 'zod';
import { normalizeTagLabels } from './normalize-tag-label';

/** Caps the comma-joined tag list so one request cannot ask for an unbounded join. */
const MAX_QUERY_TAGS = 20;
/** Separates labels in the `tags` query; tag labels never contain it. */
const TAG_QUERY_SEPARATOR = ',';

/** Parses a `tags=a,b` list query into lower-cased, deduped, non-empty labels. */
export const tagsQuerySchema = z
  .string()
  .transform((joined): readonly string[] => normalizeTagLabels(joined.split(TAG_QUERY_SEPARATOR)))
  .pipe(z.array(z.string()).max(MAX_QUERY_TAGS));
