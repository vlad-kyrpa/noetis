import {
  ButtonVariant,
  Icon,
  IconButton,
  IconName,
  Inline,
  Size,
  Space,
  Text,
  TextSize,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { TagChips } from '../TagChips/TagChips';
import type { SearchQueryChipsProps } from './types';

const CLEAR_SEARCH_LABEL = 'Clear search';

// Shows an applied search as its text plus tag chips, with an optional ✕ to clear it.
export function SearchQueryChips({ onClear, query }: SearchQueryChipsProps): ReactElement {
  return (
    <Inline aria-label="Active search" gap={Space.S2} role="group">
      {query.text !== null && (
        <Text as="span" size={TextSize.Sm}>
          {query.text}
        </Text>
      )}
      <TagChips tags={query.tags} />
      {onClear !== undefined && (
        <IconButton
          icon={<Icon name={IconName.Close} size={Size.Sm} />}
          label={CLEAR_SEARCH_LABEL}
          onClick={onClear}
          size={Size.Sm}
          variant={ButtonVariant.Ghost}
        />
      )}
    </Inline>
  );
}
