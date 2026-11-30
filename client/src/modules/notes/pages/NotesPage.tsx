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
import { useIsNoteDetailsOpen } from '../hooks/useIsNoteDetailsOpen';
import { useNoteSearch } from '../hooks/useNoteSearch';
import type { NotesOutletContext } from '../types';
import { ORDERED_NOTE_BUILT_IN_VIEWS } from '../views/built-in-views';
import { createNoteViewPath } from '../views/note-path';

const PAGE_TITLE_ID = 'notes-page-title';
const SEARCH_INPUT_ID = 'notes-search';
const SEARCH_PLACEHOLDER = '#tag some text';
const VIEWS_LIST_LABEL = 'Note views';

/**
 * Shell of the notes area: the search bar over everything, then the views list and the open
 * panel. Tablet and PC split the page in half; mobile, and any layout showing a note, shows
 * either the list or the panel.
 */
export function NotesPage(): ReactElement {
  const { reload, state, views } = useSavedViews(ViewType.Note);
  const { active, clear, inputState } = useNoteSearch();
  const isNoteDetailsOpen = useIsNoteDetailsOpen();
  // A note is long-form writing, so it takes the full width on every layout.
  const hasSplitPanes = useLayout() !== LayoutScale.Mobile && !isNoteDetailsOpen;

  const outletContext = useMemo<NotesOutletContext>(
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
      builtInViews={ORDERED_NOTE_BUILT_IN_VIEWS}
      createViewPath={createNoteViewPath}
      customViews={views}
      customViewsState={state}
      label={VIEWS_LIST_LABEL}
      onRetry={reload}
    />
  );

  return (
    <Container aria-labelledby={PAGE_TITLE_ID} as="section" px={Space.S0} size={ContainerSize.Lg}>
      <Stack>
        <AreaPageHeader headingId={PAGE_TITLE_ID} title="Notes" />
        <SearchBar
          failureMessage={inputState.failureMessage}
          id={SEARCH_INPUT_ID}
          label="Search notes"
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
