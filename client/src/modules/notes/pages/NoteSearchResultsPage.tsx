import { Box, BoxSurface, Heading } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { LayoutScale } from '../../../common/components/Layout/types';
import { LoadMoreButton } from '../../../common/components/LoadMoreButton/LoadMoreButton';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';
import { useLayout } from '../../../common/hooks/useLayout';
import { GLOBAL_SEARCH_SCOPE, searchForScope } from '../../../common/search/scope';
import { routes } from '../../../routes';
import { NoteList } from '../components/NoteList/NoteList';
import { useNoteList } from '../hooks/useNoteList';
import { useNotesOutletContext } from '../hooks/useNotesOutletContext';
import { toSearchNoteListQuery } from '../search/to-note-list-query';

const PANEL_HEADING_ID = 'note-search-results-title';
const NO_SUBMISSION = 0;
const EMPTY_MESSAGE = 'Nothing found';
const NO_SEARCH_MESSAGE = 'Enter a search above, e.g. #work roadmap';

/**
 * Results of a search run with no view open. The active search is page state, so after a
 * reload this page has nothing to show until the next submit.
 */
export function NoteSearchResultsPage(): ReactElement {
  const { activeSearch, clearSearch } = useNotesOutletContext();
  const isSplit = useLayout() !== LayoutScale.Mobile;
  const search = searchForScope({ active: activeSearch, scope: GLOBAL_SEARCH_SCOPE });
  const query = useMemo(() => (search === null ? null : toSearchNoteListQuery(search)), [search]);
  const submission = search === null ? NO_SUBMISSION : (activeSearch?.submission ?? NO_SUBMISSION);
  const noteList = useNoteList({ query, submission });

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={isSplit ? null : routes.notes.root}
        onClearSearch={clearSearch}
        search={search}
        title={<Heading.H3 id={PANEL_HEADING_ID}>Search results</Heading.H3>}
      />
      {search === null ? (
        <PanelPlaceholder>{NO_SEARCH_MESSAGE}</PanelPlaceholder>
      ) : (
        <>
          <NoteList
            emptyMessage={EMPTY_MESSAGE}
            notes={noteList.records}
            onRetry={noteList.reload}
            state={noteList.state}
          />
          <LoadMoreButton
            hasMore={noteList.hasMore}
            nextPageState={noteList.nextPageState}
            onLoadMore={noteList.loadMore}
          />
        </>
      )}
    </Box>
  );
}
