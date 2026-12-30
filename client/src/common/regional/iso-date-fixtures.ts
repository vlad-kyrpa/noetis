import { parseIsoDate } from './iso-date';
import type { IsoDate } from './types';

/** The day a test names; a typo fails the test instead of passing through a cast. */
export const toIsoDate = (text: string): IsoDate => {
  const date = parseIsoDate(text);

  if (date === undefined) {
    throw new Error(`Not a calendar day: ${text}`);
  }

  return date;
};
