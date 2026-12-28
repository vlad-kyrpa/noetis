import { Box, BoxSurface, Heading } from 'myralios-ui';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { LayoutScale } from '../../../common/components/Layout/types';
import { LoadMoreButton } from '../../../common/components/LoadMoreButton/LoadMoreButton';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { useLayout } from '../../../common/hooks/useLayout';
import { LoadState } from '../../../common/load-state/types';
import { searchForScope } from '../../../common/search/scope';
import { routes } from '../../../routes';
import { DeleteViewConfirmation } from '../../views/components/DeleteViewConfirmation/DeleteViewConfirmation';
import { ViewActions } from '../../views/components/ViewActions/ViewActions';
import { useViewActions } from '../../views/hooks/useViewActions';
import type { SavedViewsSnapshot } from '../../views/types';
import { NoteList } from '../components/NoteList/NoteList';
import { useNoteList } from '../hooks/useNoteList';
import { useNotesOutletContext } from '../hooks/useNotesOutletContext';
import { mergeNoteListQueries, toSearchNoteListQuery } from '../search/to-note-list-query';
import { ALL_NOTES_VIEW, isNoteBuiltInViewId, toViewNoteListQuery } from '../views/built-in-views';
import { createNoteViewEditPath } from '../views/note-path';

const PANEL_HEADING_ID = 'note-panel-title';
// Only mounted under `views/:viewId`, so a missing param means the route table is broken.
const MISSING_VIEW_ID = '';
const NO_SUBMISSION = 0;
const EMPTY_VIEW_MESSAGE = 'No notes yet — use + to create one';
const EMPTY_SEARCH_MESSAGE = 'Nothing found';
const LOADING_TITLE = 'Loading view…';
const MISSING_VIEW_TITLE = 'View not found';

interface ResolveViewTitleParams {
  readonly viewId: string;
  readonly views: SavedViewsSnapshot;
}

// Names the open view: the built-in label, or the saved view's title once the list is in.
const resolveViewTitle = ({ viewId, views }: ResolveViewTitleParams): string => {
  if (isNoteBuiltInViewId(viewId)) {
    return ALL_NOTES_VIEW.label;
  }

  const savedView = views.views.find((view) => view.id === viewId);

  if (savedView !== undefined) {
    return savedView.title;
  }

  return views.state === LoadState.Loading ? LOADING_TITLE : MISSING_VIEW_TITLE;
};

/**
 * One open view's notes. The view's filter and (when submitted here) the search are merged into
 * a single request; saved views get the view actions menu.
 */
export function ViewNotesPage(): ReactElement {
  const { activeSearch, clearSearch, reloadViews, views } = useNotesOutletContext();
  const { viewId = MISSING_VIEW_ID } = useParams();
  const isSplit = useLayout() !== LayoutScale.Mobile;
  const search = searchForScope({ active: activeSearch, scope: viewId });
  const submission = search === null ? NO_SUBMISSION : (activeSearch?.submission ?? NO_SUBMISSION);

  const query = useMemo(
    () =>
      mergeNoteListQueries({
        search: search === null ? null : toSearchNoteListQuery(search),
        view: toViewNoteListQuery(viewId),
      }),
    [search, viewId],
  );
  const noteList = useNoteList({ query, submission });
  const viewActions = useViewActions({
    areaRootPath: routes.notes.root,
    editPath: createNoteViewEditPath(viewId),
    reloadViews,
    viewId,
    views,
  });
  const title = resolveViewTitle({ viewId, views });
  const actions = isNoteBuiltInViewId(viewId) ? null : <ViewActions {...viewActions.menu} />;
  const isDeleteConfirmationOpen = viewActions.confirmation !== null;

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={actions}
        backTo={isSplit ? null : routes.notes.root}
        onClearSearch={clearSearch}
        search={search}
        title={<Heading.H3 id={PANEL_HEADING_ID}>{title}</Heading.H3>}
      />
      {isDeleteConfirmationOpen && <DeleteViewConfirmation {...viewActions.confirmation} />}
      <NoteList
        emptyMessage={search === null ? EMPTY_VIEW_MESSAGE : EMPTY_SEARCH_MESSAGE}
        notes={noteList.records}
        onRetry={noteList.reload}
        state={noteList.state}
      />
      <LoadMoreButton
        hasMore={noteList.hasMore}
        nextPageState={noteList.nextPageState}
        onLoadMore={noteList.loadMore}
      />
    </Box>
  );
}
