import {
  Alert,
  Box,
  BoxSurface,
  Button,
  ButtonVariant,
  Heading,
  Space,
  Stack,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { PanelPlaceholder } from '../../../common/components/PanelPlaceholder/PanelPlaceholder';
import { readReturnTo } from '../../../common/navigation/return-to';
import { LoadState } from '../../../common/load-state/types';
import { routes } from '../../../routes';
import { NoteEditor } from '../components/NoteEditor/NoteEditor';
import { useNote } from '../hooks/useNote';
import type { NoteDetailsState } from '../types';

const PANEL_HEADING_ID = 'note-details-title';
const PANEL_LABEL = 'Note';
// Only mounted under `:noteId`, so a missing param means the route table is broken.
const MISSING_NOTE_ID = '';
const LOADING_TITLE = 'Loading note…';
const MISSING_TITLE = 'Note not found';
const FAILED_TITLE = 'Note';
const FAILURE_MESSAGE = 'Could not load the note.';
const MISSING_MESSAGE = 'This note does not exist or was deleted.';

interface NoteDetailsStatusProps extends NoteDetailsState {
  readonly backTo: string;
}

// Names the panel while there is no note to edit: loading, not found, or failed.
const resolveStatusTitle = ({ isMissing, state }: NoteDetailsState): string => {
  if (isMissing) {
    return MISSING_TITLE;
  }

  return state === LoadState.Failed ? FAILED_TITLE : LOADING_TITLE;
};

// The page without a note: a header with back, then a not-found note, a retry, or nothing while
// loading.
function NoteDetailsStatus({ backTo, ...noteDetails }: NoteDetailsStatusProps): ReactElement {
  const { isMissing, reload, state } = noteDetails;
  const hasFailed = !isMissing && state === LoadState.Failed;

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>{resolveStatusTitle(noteDetails)}</Heading.H3>}
      />
      {isMissing && <PanelPlaceholder>{MISSING_MESSAGE}</PanelPlaceholder>}
      {hasFailed && (
        <Stack p={Space.S4}>
          <Alert
            action={
              <Button onClick={reload} variant={ButtonVariant.Secondary}>
                Retry
              </Button>
            }
            tone={Tone.Danger}
          >
            {FAILURE_MESSAGE}
          </Alert>
        </Stack>
      )}
    </Box>
  );
}

/**
 * `/notes/:noteId`: one note, always editable. Back returns to the list it was opened from (kept in
 * navigation state), or to `/notes` when opened directly. A save swaps in the returned note; keying the
 * editor on `updatedAt` re-seeds its fields.
 */
export function NoteDetailsPage(): ReactElement {
  const { noteId = MISSING_NOTE_ID } = useParams();
  const { state: navigationState } = useLocation();
  const noteDetails = useNote(noteId);
  const backTo = readReturnTo(navigationState) ?? routes.notes.root;

  if (noteDetails.note === null) {
    return <NoteDetailsStatus backTo={backTo} {...noteDetails} />;
  }

  return (
    <Box aria-label={PANEL_LABEL} as="section" bordered surface={BoxSurface.Muted}>
      <NoteEditor
        backTo={backTo}
        key={`${noteDetails.note.id}:${noteDetails.note.updatedAt}`}
        note={noteDetails.note}
        onSaved={noteDetails.replaceNote}
      />
    </Box>
  );
}
