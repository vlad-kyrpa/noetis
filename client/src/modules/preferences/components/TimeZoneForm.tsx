import { Alert, Button, ButtonVariant, Field, Select, Stack, Tone } from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import { useTimeZoneForm } from '../hooks/useTimeZoneForm';

const TIME_ZONE_FIELD_ID = 'time-zone-form-zone';
const LOAD_FAILURE_MESSAGE =
  "Your saved time zone could not be loaded, so this browser's zone is used.";

// Lets the user choose the zone all dates and times are shown in.
export function TimeZoneForm(): ReactElement {
  const {
    canSave,
    failureMessage,
    hasLoadFailed,
    isSaving,
    save,
    selectedTimeZone,
    selectTimeZone,
    timeZoneOptions,
  } = useTimeZoneForm();
  const saveLabel = isSaving ? 'Saving…' : 'Save time zone';

  // Keeps the browser from navigating; an unchanged choice has nothing to save.
  const submitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (canSave) {
      void save();
    }
  };

  return (
    <form noValidate onSubmit={submitForm}>
      <Stack>
        {hasLoadFailed && <Alert tone={Tone.Warning}>{LOAD_FAILURE_MESSAGE}</Alert>}
        <Field
          disabled={isSaving}
          error={failureMessage ?? undefined}
          id={TIME_ZONE_FIELD_ID}
          label="Time zone"
        >
          <Select onChange={(event) => selectTimeZone(event.target.value)} value={selectedTimeZone}>
            {timeZoneOptions.map((timeZone) => (
              <option key={timeZone} value={timeZone}>
                {timeZone}
              </option>
            ))}
          </Select>
        </Field>
        <Button disabled={!canSave} type="submit" variant={ButtonVariant.Secondary}>
          {saveLabel}
        </Button>
      </Stack>
    </form>
  );
}
