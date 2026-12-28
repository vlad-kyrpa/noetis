import { useCallback, useMemo, useState } from 'react';
import { parseTagsText } from '../../../common/tags/tags-text';
import { NO_VIEW_FORM_FEEDBACK, toViewFormFeedback } from '../api/view-form-feedback';
import { ViewFormState } from '../types';
import type { UseViewFormParams, ViewFormModel, ViewType } from '../types';

// Owns the create and edit view forms: values, the saved form of the tags, feedback, and
// submit. With one allowed type the form never shows a picker. Initial values are read once, on
// mount.
export function useViewForm({
  initialValues,
  onSaved,
  saveView,
  types,
}: UseViewFormParams): ViewFormModel {
  const [type, setRawType] = useState(initialValues.type);
  const [title, setRawTitle] = useState(initialValues.title);
  const [tagsText, setRawTagsText] = useState(initialValues.tagsText);
  const [feedback, setFeedback] = useState(NO_VIEW_FORM_FEEDBACK);
  const [state, setState] = useState(ViewFormState.Ready);
  const tags = useMemo(() => parseTagsText(tagsText), [tagsText]);

  const setType = useCallback((nextType: ViewType): void => {
    setRawType(nextType);
    setFeedback(NO_VIEW_FORM_FEEDBACK);
  }, []);

  const setTitle = useCallback((nextTitle: string): void => {
    setRawTitle(nextTitle);
    setFeedback(NO_VIEW_FORM_FEEDBACK);
  }, []);

  const setTagsText = useCallback((nextTagsText: string): void => {
    setRawTagsText(nextTagsText);
    setFeedback(NO_VIEW_FORM_FEEDBACK);
  }, []);

  const submit = useCallback(async (): Promise<void> => {
    setState(ViewFormState.Submitting);
    setFeedback(NO_VIEW_FORM_FEEDBACK);
    const saveResult = await saveView({ tags, title: title.trim(), type });
    setState(ViewFormState.Ready);

    if (saveResult.ok) {
      onSaved(saveResult.value);
      return;
    }

    setFeedback(toViewFormFeedback(saveResult.error));
  }, [onSaved, saveView, tags, title, type]);

  return {
    feedback,
    setTagsText,
    setTitle,
    setType,
    state,
    submit,
    tags,
    types,
    values: { tagsText, title, type },
  };
}
