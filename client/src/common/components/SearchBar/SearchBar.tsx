import {
  Button,
  ButtonVariant,
  Icon,
  IconName,
  Inline,
  Input,
  Space,
  Stack,
  Text,
  TextSize,
  TextTone,
} from 'myralios-ui';
import type { FormEvent, ReactElement } from 'react';
import type { SearchBarProps } from './types';
import './SearchBar.css';

// Presentational search form: Enter or the button submits, typing only reports the text. The
// parse failure sits under the input and is linked to it for assistive technology.
export function SearchBar({
  failureMessage,
  id,
  label,
  onChange,
  onSubmit,
  placeholder,
  value,
}: SearchBarProps): ReactElement {
  const failureId = `${id}-failure`;
  const hasFailure = failureMessage !== null;

  // Keeps the browser from navigating; the owner decides what a submit does.
  const submitSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Stack as="form" gap={Space.S2} noValidate onSubmit={submitSearch} role="search">
      <Inline gap={Space.S2} wrap={false}>
        <Input
          aria-describedby={hasFailure ? failureId : undefined}
          aria-label={label}
          autoComplete="off"
          className="search-bar-input"
          enterKeyHint="search"
          id={id}
          invalid={hasFailure}
          leading={<Icon name={IconName.Search} />}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          type="search"
          value={value}
        />
        <Button type="submit" variant={ButtonVariant.Secondary}>
          Search
        </Button>
      </Inline>
      {hasFailure && (
        <Text id={failureId} size={TextSize.Sm} tone={TextTone.Danger}>
          {failureMessage}
        </Text>
      )}
    </Stack>
  );
}
