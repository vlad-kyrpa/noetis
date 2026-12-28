import { decodePageOf, isRecord, isStringArray } from '../../../common/api/decoders';
import type { Decoder, RecordPage } from '../../../common/api/types';
import type { Note, NoteSummary } from '../types';

/** Accepts a listed note only when every field has its wire type, so rows never see partial data. */
export const decodeNoteSummary: Decoder<NoteSummary> = (value) => {
  if (!isRecord(value)) {
    return undefined;
  }

  const { createdAt, id, linkedNoteIds, linkedTaskIds, tags, title, updatedAt, userId } = value;
  const hasIdentityFields = typeof id === 'string' && typeof userId === 'string';
  const hasTimestamps = typeof createdAt === 'string' && typeof updatedAt === 'string';
  const hasTextFields = hasIdentityFields && hasTimestamps && typeof title === 'string';
  const hasListFields =
    isStringArray(linkedNoteIds) && isStringArray(linkedTaskIds) && isStringArray(tags);

  if (!hasTextFields || !hasListFields) {
    return undefined;
  }

  return { createdAt, id, linkedNoteIds, linkedTaskIds, tags, title, updatedAt, userId };
};

/** A full note is a summary plus its body. */
export const decodeNote: Decoder<Note> = (value) => {
  const summary = decodeNoteSummary(value);
  const body = isRecord(value) ? value.body : undefined;

  return summary !== undefined && typeof body === 'string' ? { ...summary, body } : undefined;
};

/** Accepts a page only when every row decodes; one bad row rejects the whole page. */
export const decodeNoteSummaryPage: Decoder<RecordPage<NoteSummary>> =
  decodePageOf(decodeNoteSummary);
