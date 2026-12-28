import { Box, BoxSurface, Heading } from 'myralios-ui';
import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { LayoutScale } from '../../../common/components/Layout/types';
import { useLayout } from '../../../common/hooks/useLayout';
import { routes } from '../../../routes';
import { LoadMoreButton } from '../../../common/components/LoadMoreButton/LoadMoreButton';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { TaskList } from '../components/TaskList/TaskList';
import { useTaskList } from '../hooks/useTaskList';
import { useTasksOutletContext } from '../hooks/useTasksOutletContext';
import { GLOBAL_SEARCH_SCOPE, searchForScope } from '../../../common/search/scope';
import { toSearchTaskListQuery } from '../search/to-task-list-query';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';

const PANEL_HEADING_ID = 'search-results-title';
const NO_SUBMISSION = 0;
const EMPTY_MESSAGE = 'Nothing found';
const NO_SEARCH_MESSAGE = 'Enter a search above, e.g. #work review';

/**
 * Results of a search run with no view open. The active search is page state, so after a
 * reload this page has nothing to show until the next submit.
 */
export function SearchResultsPage(): ReactElement {
  const { activeSearch, clearSearch } = useTasksOutletContext();
  const isSplit = useLayout() !== LayoutScale.Mobile;
  const search = searchForScope({ active: activeSearch, scope: GLOBAL_SEARCH_SCOPE });
  const query = useMemo(() => (search === null ? null : toSearchTaskListQuery(search)), [search]);
  const submission = search === null ? NO_SUBMISSION : (activeSearch?.submission ?? NO_SUBMISSION);
  const taskList = useTaskList({ query, submission });

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={isSplit ? null : routes.tasks.root}
        onClearSearch={clearSearch}
        search={search}
        title={<Heading.H3 id={PANEL_HEADING_ID}>Search results</Heading.H3>}
      />
      {search === null ? (
        <PanelPlaceholder>{NO_SEARCH_MESSAGE}</PanelPlaceholder>
      ) : (
        <>
          <TaskList
            dayGroups={null}
            emptyMessage={EMPTY_MESSAGE}
            isDueDateShown
            onRetry={taskList.reload}
            state={taskList.state}
            tasks={taskList.records}
          />
          <LoadMoreButton
            hasMore={taskList.hasMore}
            nextPageState={taskList.nextPageState}
            onLoadMore={taskList.loadMore}
          />
        </>
      )}
    </Box>
  );
}
