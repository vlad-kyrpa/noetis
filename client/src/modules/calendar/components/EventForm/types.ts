import type { ReactNode } from 'react';
import type { EventFormModel } from '../../types';

/** The fields plus the buttons under them, which differ between create and edit. */
export interface EventFormProps {
  readonly actions: ReactNode;
  readonly form: EventFormModel;
  readonly onSubmit: () => void;
}

/** One end of the time block. */
export interface EventBlockFieldsProps {
  readonly date: string;
  readonly isBusy: boolean;
  readonly issue: string | undefined;
  readonly label: string;
  readonly onDateChange: (date: string) => void;
  readonly onTimeChange: (time: string) => void;
  readonly time: string;
}
