import { formatTagsText } from '../../common/tags/tags-text';
import { ViewType } from './types';
import type { View, ViewFormValues } from './types';

// An empty form; the first allowed type is the default.
export const createBlankViewFormValues = (types: readonly ViewType[]): ViewFormValues => ({
  tagsText: '',
  title: '',
  type: types[0] ?? ViewType.Task,
});

// Prefills the form with a saved view, its tags as editable text.
export const toViewFormValues = ({ tags, title, type }: View): ViewFormValues => ({
  tagsText: formatTagsText(tags),
  title,
  type,
});
