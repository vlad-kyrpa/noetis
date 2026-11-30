import { Circle, CircleCheck } from 'lucide-react';
import {
  Alert,
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Icon,
  Size,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { NavLink } from 'react-router-dom';
import { LoadState } from '../../../../common/load-state/types';
import type {
  CustomViewsSectionProps,
  ViewsListItemContentProps,
  ViewsListItemProps,
  ViewsListProps,
} from './types';
import './ViewsList.css';

const TAG_PREFIX = '#';
const NO_TAGS: readonly string[] = [];
const LOADING_MESSAGE = 'Loading views…';
const FAILURE_MESSAGE = 'Could not load your views.';
const EMPTY_MESSAGE = 'No views yet — use + to create one';

// One view row; NavLink exposes the open view via `aria-current` and the marker mirrors it visually.
function ViewsListItem({ label, tags, to }: ViewsListItemProps): ReactElement {
  return (
    <li>
      <NavLink className="views-list-link" to={to}>
        {({ isActive }) => <ViewsListItemContent isActive={isActive} label={label} tags={tags} />}
      </NavLink>
    </li>
  );
}

// Selection marker, title, and tags of a view row, rendered once the active state is known.
function ViewsListItemContent({ isActive, label, tags }: ViewsListItemContentProps): ReactElement {
  const SelectionIcon = isActive ? CircleCheck : Circle;
  const selectionTone = isActive ? TextTone.Primary : TextTone.Muted;
  const tagsLabel = tags.map((tag) => `${TAG_PREFIX}${tag}`).join(' ');

  return (
    <>
      <Icon size={Size.Sm} tone={selectionTone}>
        <SelectionIcon />
      </Icon>
      <Text as="span" className="views-list-title">
        {label}
      </Text>
      {tags.length > 0 && (
        <Text as="span" size={TextSize.Sm} tone={TextTone.Muted}>
          {tagsLabel}
        </Text>
      )}
    </>
  );
}

// Renders the saved views, or the loading, failure, or empty state in their place.
function CustomViewsSection({
  createViewPath,
  onRetry,
  state,
  views,
}: CustomViewsSectionProps): ReactElement {
  if (state === LoadState.Failed) {
    return (
      <Stack className="views-list-status" p={Space.S4}>
        <Alert
          action={
            <Button onClick={onRetry} variant={ButtonVariant.Secondary}>
              Retry
            </Button>
          }
          tone={Tone.Danger}
        >
          {FAILURE_MESSAGE}
        </Alert>
      </Stack>
    );
  }

  const isFirstLoad = state === LoadState.Loading && views.length === 0;

  if (isFirstLoad) {
    return (
      <Stack className="views-list-status" p={Space.S4}>
        <Alert tone={Tone.Info}>{LOADING_MESSAGE}</Alert>
      </Stack>
    );
  }

  if (views.length === 0) {
    return (
      <Stack className="views-list-status" p={Space.S4}>
        <Text tone={TextTone.Muted}>{EMPTY_MESSAGE}</Text>
      </Stack>
    );
  }

  return (
    <ul aria-busy={state === LoadState.Loading} className="views-list-group">
      {views.map((view) => (
        <ViewsListItem
          key={view.id}
          label={view.title}
          tags={view.tags}
          to={createViewPath(view.id)}
        />
      ))}
    </ul>
  );
}

/** Lists an area's built-in views first and the user's saved views of that area below them. */
export function ViewsList({
  builtInViews,
  createViewPath,
  customViews,
  customViewsState,
  label,
  onRetry,
}: ViewsListProps): ReactElement {
  return (
    <Box aria-label={label} as="nav" bordered surface={BoxSurface.Muted}>
      <ul className="views-list-group">
        {builtInViews.map((view) => (
          <ViewsListItem
            key={view.id}
            label={view.label}
            tags={NO_TAGS}
            to={createViewPath(view.id)}
          />
        ))}
      </ul>
      <CustomViewsSection
        createViewPath={createViewPath}
        onRetry={onRetry}
        state={customViewsState}
        views={customViews}
      />
    </Box>
  );
}
