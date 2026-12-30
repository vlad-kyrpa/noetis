import { Button, ButtonVariant, Inline, Size, Space, Text, TextSize, TextTone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { LoadState } from '../../../../common/load-state/types';
import type { TagFilterProps } from './types';

const FILTER_LABEL = 'Filter by tags';
const FAILURE_MESSAGE = 'Could not load tags.';
const TAG_PREFIX = '#';

/** Toggles of the user's tags; events must have every selected one. */
export function TagFilter({
  onRetry,
  onToggle,
  options,
  selected,
  state,
}: TagFilterProps): ReactElement | null {
  const hasFailed = state === LoadState.Failed;
  const isHidden = !hasFailed && options.length === 0;

  if (isHidden) {
    return null;
  }

  return (
    <Inline aria-label={FILTER_LABEL} gap={Space.S2} role="group">
      {options.map((label) => {
        const isSelected = selected.includes(label);

        return (
          <Button
            aria-pressed={isSelected}
            key={label}
            onClick={() => onToggle(label)}
            size={Size.Sm}
            variant={isSelected ? ButtonVariant.Primary : ButtonVariant.Secondary}
          >
            {`${TAG_PREFIX}${label}`}
          </Button>
        );
      })}
      {hasFailed && (
        <>
          <Text as="span" size={TextSize.Sm} tone={TextTone.Danger}>
            {FAILURE_MESSAGE}
          </Text>
          <Button onClick={onRetry} size={Size.Sm} variant={ButtonVariant.Ghost}>
            Retry
          </Button>
        </>
      )}
    </Inline>
  );
}
