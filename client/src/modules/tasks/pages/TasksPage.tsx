import { Container, ContainerSize, Space, Stack } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { useOutlet } from 'react-router-dom';
import { AreaPageHeader } from '../../../common/components/AreaPageHeader/AreaPageHeader';
import { LayoutScale } from '../../../common/components/Layout/types';
import { NoViewSelected } from '../../../common/components/NoViewSelected/NoViewSelected';
import { SearchBar } from '../../../common/components/SearchBar/SearchBar';
import { SplitPanes } from '../../../common/components/SplitPanes/SplitPanes';
import { useLayout } from '../../../common/hooks/useLayout';
import { ViewsList } from '../../views/components/ViewsList/ViewsList';
import { useSavedViews } from '../../views/hooks/useSavedViews';
import { ViewType } from '../../views/types';
import { useIsTaskDetailsOpen } from '../hooks/useIsTaskDetailsOpen';
import { useTaskSearch } from '../hooks/useTaskSearch';
import type { TasksOutletContext } from '../types';
import { ORDERED_BUILT_IN_VIEWS } from '../views/built-in-views';
import { createTaskViewPath } from '../views/view-path';

const PAGE_TITLE_ID = 'tasks-page-title';
const SEARCH_INPUT_ID = 'tasks-search';
const SEARCH_PLACEHOLDER = '#tag some text';
const VIEWS_LIST_LABEL = 'Task views';

/**
 * Shell of the tasks area: the search bar over everything, then the views list and the open
 * panel. Tablet and PC split the page in half; mobile, and any layout showing a task's details,
 * shows either the list or the panel.
 */
export function TasksPage(): ReactElement {
  const { reload, state, views } = useSavedViews(ViewType.Task);
  const { active, clear, inputState } = useTaskSearch();
  const isTaskDetailsOpen = useIsTaskDetailsOpen();
  // A task's details are long-form writing, so they take the full width on every layout.
  const hasSplitPanes = useLayout() !== LayoutScale.Mobile && !isTaskDetailsOpen;

  const outletContext = useMemo<TasksOutletContext>(
    () => ({
      activeSearch: active,
      clearSearch: clear,
      reloadViews: reload,
      views: { state, views },
    }),
    [active, clear, reload, state, views],
  );
  const panel = useOutlet(outletContext);
  const viewsList = (
    <ViewsList
      builtInViews={ORDERED_BUILT_IN_VIEWS}
      createViewPath={createTaskViewPath}
      customViews={views}
      customViewsState={state}
      label={VIEWS_LIST_LABEL}
      onRetry={reload}
    />
  );

  return (
    <Container aria-labelledby={PAGE_TITLE_ID} as="section" px={Space.S0} size={ContainerSize.Lg}>
      <Stack>
        <AreaPageHeader headingId={PAGE_TITLE_ID} title="Tasks" />
        <SearchBar
          failureMessage={inputState.failureMessage}
          id={SEARCH_INPUT_ID}
          label="Search tasks"
          onChange={inputState.setInput}
          onSubmit={inputState.submit}
          placeholder={SEARCH_PLACEHOLDER}
          value={inputState.input}
        />
        {hasSplitPanes ? (
          <SplitPanes primary={viewsList} secondary={panel ?? <NoViewSelected />} />
        ) : (
          (panel ?? viewsList)
        )}
      </Stack>
    </Container>
  );
}
