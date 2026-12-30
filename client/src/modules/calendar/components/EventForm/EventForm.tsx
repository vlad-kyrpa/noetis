import { Alert, Field, Grid, Input, Select, Space, Stack, Textarea, Tone } from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { TagChips } from '../../../../common/components/TagChips/TagChips';
import { parseTagsText } from '../../../../common/tags/tags-text';
import { EventFrequency } from '../../types';
import type { EventBlockFieldsProps, EventFormProps } from './types';

const FIELD_MIN_COLUMN_WIDTH = 'var(--event-form-field-min-width)';
const NO_REPEAT_VALUE = '';
const NO_REPEAT_LABEL = 'Does not repeat';
const EVENT_FREQUENCIES: readonly EventFrequency[] = Object.values(EventFrequency);

const FREQUENCY_TO_LABEL: Readonly<Record<EventFrequency, string>> = {
  [EventFrequency.Daily]: 'Every day',
  [EventFrequency.Weekly]: 'Every week',
  [EventFrequency.Monthly]: 'Every month',
  [EventFrequency.Yearly]: 'Every year',
};

// The date and time of one end of the event's block.
function EventBlockFields({
  date,
  isBusy,
  issue,
  label,
  onDateChange,
  onTimeChange,
  time,
}: EventBlockFieldsProps): ReactElement {
  return (
    <Grid gap={Space.S4} minColumnWidth={FIELD_MIN_COLUMN_WIDTH}>
      <Field disabled={isBusy} error={issue} label={`${label} date`} required>
        <Input onChange={(event) => onDateChange(event.target.value)} type="date" value={date} />
      </Field>
      <Field disabled={isBusy} label={`${label} time`} required>
        <Input onChange={(event) => onTimeChange(event.target.value)} type="time" value={time} />
      </Field>
    </Grid>
  );
}

/** The fields of an event; dates and times are in the regional time zone. */
export function EventForm({ actions, form, onSubmit }: EventFormProps): ReactElement {
  const { draft, feedback, isBusy, updateDraft } = form;
  const { endsAt, startsAt, tags: tagsIssue, title: titleIssue, until } = feedback.issues;
  const tags = parseTagsText(draft.tagsText);
  const isRepeating = draft.frequency !== null;

  // Keeps the browser from navigating so the hooks can validate and send.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!isBusy) {
      onSubmit();
    }
  };

  // The select only knows strings; anything but a frequency means no repeat.
  const selectFrequency = (chosenValue: string): void =>
    updateDraft({
      frequency: EVENT_FREQUENCIES.find((frequency) => frequency === chosenValue) ?? null,
    });

  return (
    <Stack as="form" noValidate onSubmit={submitForm}>
      {feedback.message !== null && <Alert tone={Tone.Danger}>{feedback.message}</Alert>}
      <Field disabled={isBusy} error={titleIssue} label="Title" required>
        <Input
          onChange={(event) => updateDraft({ title: event.target.value })}
          placeholder="e.g. Release planning"
          value={draft.title}
        />
      </Field>
      <EventBlockFields
        date={draft.startDate}
        isBusy={isBusy}
        issue={startsAt}
        label="Start"
        onDateChange={(startDate) => updateDraft({ startDate })}
        onTimeChange={(startTime) => updateDraft({ startTime })}
        time={draft.startTime}
      />
      <EventBlockFields
        date={draft.endDate}
        isBusy={isBusy}
        issue={endsAt}
        label="End"
        onDateChange={(endDate) => updateDraft({ endDate })}
        onTimeChange={(endTime) => updateDraft({ endTime })}
        time={draft.endTime}
      />
      <Grid gap={Space.S4} minColumnWidth={FIELD_MIN_COLUMN_WIDTH}>
        <Field disabled={isBusy} label="Repeat">
          <Select
            onChange={(event) => selectFrequency(event.target.value)}
            value={draft.frequency ?? NO_REPEAT_VALUE}
          >
            <option value={NO_REPEAT_VALUE}>{NO_REPEAT_LABEL}</option>
            {EVENT_FREQUENCIES.map((frequency) => (
              <option key={frequency} value={frequency}>
                {FREQUENCY_TO_LABEL[frequency]}
              </option>
            ))}
          </Select>
        </Field>
        {isRepeating && (
          <Field disabled={isBusy} error={until} label="Last day (optional)">
            <Input
              onChange={(event) => updateDraft({ lastDay: event.target.value })}
              type="date"
              value={draft.lastDay}
            />
          </Field>
        )}
      </Grid>
      <Stack gap={Space.S2}>
        <Field disabled={isBusy} error={tagsIssue} label="Tags (comma-separated)">
          <Input
            onChange={(event) => updateDraft({ tagsText: event.target.value })}
            placeholder="work, planning"
            value={draft.tagsText}
          />
        </Field>
        <TagChips tags={tags} />
      </Stack>
      <Field disabled={isBusy} label="Description">
        <Textarea
          autoResize
          onChange={(event) => updateDraft({ description: event.target.value })}
          value={draft.description}
        />
      </Field>
      {actions}
    </Stack>
  );
}
