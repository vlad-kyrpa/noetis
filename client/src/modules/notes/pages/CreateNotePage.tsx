import { Box, BoxSurface, Heading, Space, Stack } from 'myralios-ui';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PanelHeader } from '../../../common/components/PanelHeader/PanelHeader';
import { createReturnToState, readReturnTo } from '../../../common/navigation/return-to';
import { routes } from '../../../routes';
import { NoteForm } from '../components/NoteForm/NoteForm';
import type { NoteFormLabels } from '../components/NoteForm/types';
import { useCreateNoteForm } from '../hooks/useCreateNoteForm';
import { useNotesOutletContext } from '../hooks/useNotesOutletContext';
import type { Note } from '../types';
import { resolveNoteDraftDefaults } from '../views/note-draft-defaults';
import { createNoteDetailsPath } from '../views/note-path';

const PANEL_HEADING_ID = 'create-note-title';
const CREATE_NOTE_LABELS: NoteFormLabels = { submit: 'Create note', submitting: 'Creating…' };

/**
 * `/notes/new`, opened by + from any note list. A saved view prefills its tags. A created note
 * opens right away (its back link still returns to the origin list); cancel returns there too.
 */
export function CreateNotePage(): ReactElement {
  const { views } = useNotesOutletContext();
  const { state: navigationState } = useLocation();
  const navigate = useNavigate();
  const returnTo = readReturnTo(navigationState);
  const origin = returnTo ?? routes.notes.root;

  // Seeded once: later view list reloads must not overwrite what the user already typed.
  const [defaults] = useState(() => resolveNoteDraftDefaults({ returnTo, views: views.views }));

  const openCreatedNote = useCallback(
    (note: Note): void => {
      void navigate(createNoteDetailsPath(note.id), {
        replace: true,
        state: createReturnToState(origin),
      });
    },
    [navigate, origin],
  );

  const returnToOrigin = useCallback((): void => {
    void navigate(origin);
  }, [navigate, origin]);

  const form = useCreateNoteForm({ defaults, onCreated: openCreatedNote });

  return (
    <Box aria-labelledby={PANEL_HEADING_ID} as="section" bordered surface={BoxSurface.Muted}>
      <PanelHeader
        actions={null}
        backTo={null}
        search={null}
        title={<Heading.H3 id={PANEL_HEADING_ID}>Create note</Heading.H3>}
      />
      <Stack p={Space.S4}>
        <NoteForm
          form={form}
          isSubmitAllowed
          labels={CREATE_NOTE_LABELS}
          onCancel={returnToOrigin}
        />
      </Stack>
    </Box>
  );
}
