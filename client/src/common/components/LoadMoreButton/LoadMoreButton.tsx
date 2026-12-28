import { Align, Alert, Button, ButtonVariant, Space, Stack, Tone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { NextPageState } from '../../load-state/types';
import type { LoadMoreButtonProps } from './types';

const LOAD_MORE_LABEL = 'Load more';
const LOADING_LABEL = 'Loading more…';
const FAILURE_MESSAGE = 'Could not load more.';

/**
 * Offers the next page under a list. A failure is explained next to a retry, and the live region
 * announces loading to screen readers.
 */
export function LoadMoreButton({
  hasMore,
  nextPageState,
  onLoadMore,
}: LoadMoreButtonProps): ReactElement | null {
  if (!hasMore) {
    return null;
  }

  const isLoading = nextPageState === NextPageState.Loading;
  const isFailed = nextPageState === NextPageState.Failed;
  const buttonLabel = isLoading ? LOADING_LABEL : LOAD_MORE_LABEL;

  return (
    <Stack aria-live="polite" p={Space.S4}>
      {isFailed ? (
        <Alert
          action={
            <Button onClick={onLoadMore} variant={ButtonVariant.Secondary}>
              Retry
            </Button>
          }
          tone={Tone.Danger}
        >
          {FAILURE_MESSAGE}
        </Alert>
      ) : (
        <Stack align={Align.Center}>
          <Button loading={isLoading} onClick={onLoadMore} variant={ButtonVariant.Secondary}>
            {buttonLabel}
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
