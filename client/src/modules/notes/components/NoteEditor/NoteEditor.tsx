import { Heading, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import { PanelHeader } from '../../../../common/components/PanelHeader/PanelHeader';
import { RecordTimestamps } from '../../../../common/components/RecordTimestamps/RecordTimestamps';
import { useNoteEditForm } from '../../hooks/useNoteEditForm';
import { NoteForm } from '../NoteForm/NoteForm';
import type { NoteFormLabels } from '../NoteForm/types';
import type { NoteEditorProps } from './types';

const HEADING_ID = 'note-editor-title';
const EDIT_NOTE_LABELS: NoteFormLabels = { submit: 'Save', submitting: 'Saving…' };

/**
 * One note as an always-editable page: the saved title on top, the fields, then its timestamps.
 * Save stays disabled until something differs from the saved note.
 */
export function NoteEditor({ backTo, note, onSaved }: NoteEditorProps): ReactElement {
  const form = useNoteEditForm({ note, onSaved });

  return (
    <>
      <PanelHeader
        actions={null}
        backTo={backTo}
        search={null}
        title={<Heading.H3 id={HEADING_ID}>{note.title}</Heading.H3>}
      />
      <Stack gap={Space.S6} p={Space.S4}>
        <NoteForm
          form={form}
          isSubmitAllowed={form.isDirty}
          labels={EDIT_NOTE_LABELS}
          onCancel={null}
        />
        <RecordTimestamps createdAt={note.createdAt} updatedAt={note.updatedAt} />
      </Stack>
    </>
  );
}
