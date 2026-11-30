import {
  Alert,
  Button,
  ButtonVariant,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
  Tone,
} from 'myralios-ui';
import type { ReactElement } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { createReturnToState } from '../../../../common/navigation/return-to';
import { LoadState } from '../../../../common/load-state/types';
import { formatTimestamp } from '../../../../common/regional/format-date';
import { useRegional } from '../../../../common/regional/useRegional';
import { createNoteDetailsPath } from '../../views/note-path';
import type { NoteListProps, NoteRowProps } from './types';
import './NoteList.css';

const LOADING_MESSAGE = 'Loading notes…';
const FAILURE_MESSAGE = 'Could not load notes.';

// One note row linking to the note: title, tags and when it last changed. The link carries the
// current list URL so the note can return to it.
function NoteRow({ note }: NoteRowProps): ReactElement {
  const { settings } = useRegional();
  const { locale, timeZone } = settings;
  const { pathname, search } = useLocation();
  const updatedLabel = formatTimestamp({ locale, timeZone, timestamp: note.updatedAt });

  return (
    <li className="note-row">
      <NavLink
        className="note-row-link"
        state={createReturnToState(`${pathname}${search}`)}
        to={createNoteDetailsPath(note.id)}
      >
        <Text as="span" className="note-row-title">
          {note.title}
        </Text>
        <TagChips tags={note.tags} />
        <Text
          as="time"
          className="note-row-time"
          dateTime={note.updatedAt}
          size={TextSize.Sm}
          tone={TextTone.Muted}
        >
          {updatedLabel}
        </Text>
      </NavLink>
    </li>
  );
}

/**
 * Renders the notes list's loading, failure and empty states, or its rows. While reloading, the
 * previous rows stay visible and are marked busy.
 */
export function NoteList({ emptyMessage, notes, onRetry, state }: NoteListProps): ReactElement {
  const isLoading = state === LoadState.Loading;

  if (state === LoadState.Failed) {
    return (
      <Stack p={Space.S4}>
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

  if (isLoading && notes.length === 0) {
    return (
      <Stack p={Space.S4}>
        <Alert tone={Tone.Info}>{LOADING_MESSAGE}</Alert>
      </Stack>
    );
  }

  if (notes.length === 0) {
    return (
      <Stack p={Space.S4}>
        <Text tone={TextTone.Muted}>{emptyMessage}</Text>
      </Stack>
    );
  }

  return (
    <ul aria-busy={isLoading} className="note-list note-rows">
      {notes.map((note) => (
        <NoteRow key={note.id} note={note} />
      ))}
    </ul>
  );
}
