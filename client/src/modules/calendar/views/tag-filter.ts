import type { ListFilterTagsParams, ToggleTagLabelParams } from '../types';

/** Selects an unselected tag and drops a selected one. */
export const toggleTagLabel = ({ label, tags }: ToggleTagLabelParams): readonly string[] =>
  tags.includes(label) ? tags.filter((tag) => tag !== label) : [...tags, label];

/** The tags the filter offers: a selected tag missing from the list must stay removable. */
export const listFilterTags = ({
  available,
  selected,
}: ListFilterTagsParams): readonly string[] => [...new Set([...available, ...selected])];
