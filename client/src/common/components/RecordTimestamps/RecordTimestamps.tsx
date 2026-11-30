import { Inline, Space, Text, TextSize, TextTone } from 'myralios-ui';
import type { ReactElement } from 'react';
import { formatTimestamp } from '../../regional/format-date';
import { useRegional } from '../../regional/useRegional';
import type { RecordTimestampsProps } from './types';

/** Read-only created/updated times of a saved record, shown in the regional time zone. */
export function RecordTimestamps({ createdAt, updatedAt }: RecordTimestampsProps): ReactElement {
  const { settings } = useRegional();
  const { locale, timeZone } = settings;

  return (
    <Inline as="dl" gap={Space.S4}>
      <Inline gap={Space.S2}>
        <Text as="dt" size={TextSize.Sm} tone={TextTone.Muted}>
          Created
        </Text>
        <Text as="dd" size={TextSize.Sm} tone={TextTone.Muted}>
          <time dateTime={createdAt}>
            {formatTimestamp({ locale, timeZone, timestamp: createdAt })}
          </time>
        </Text>
      </Inline>
      <Inline gap={Space.S2}>
        <Text as="dt" size={TextSize.Sm} tone={TextTone.Muted}>
          Updated
        </Text>
        <Text as="dd" size={TextSize.Sm} tone={TextTone.Muted}>
          <time dateTime={updatedAt}>
            {formatTimestamp({ locale, timeZone, timestamp: updatedAt })}
          </time>
        </Text>
      </Inline>
    </Inline>
  );
}
