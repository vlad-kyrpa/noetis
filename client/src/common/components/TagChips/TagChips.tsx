import { Badge, BadgeVariant, Inline, Size, Space } from 'myralios-ui';
import type { ReactElement } from 'react';
import type { TagChipsProps } from './types';
import './TagChips.css';

const TAG_PREFIX = '#';

// Shows tag labels as `#label` badges; renders nothing for an empty list.
export function TagChips({ tags }: TagChipsProps): ReactElement | null {
  if (tags.length === 0) {
    return null;
  }

  return (
    <Inline as="ul" className="tag-chips" gap={Space.S2}>
      {tags.map((tag) => (
        <li key={tag}>
          <Badge size={Size.Sm} variant={BadgeVariant.Outline}>{`${TAG_PREFIX}${tag}`}</Badge>
        </li>
      ))}
    </Inline>
  );
}
