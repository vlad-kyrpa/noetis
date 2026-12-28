import type { OwnedValue, ValuesByOwner } from '../types';

const NO_VALUES: readonly string[] = [];

/** Groups link-table rows so each record can read its relations without another query. */
export const groupValuesByOwner = (ownedValues: readonly OwnedValue[]): ValuesByOwner =>
  ownedValues.reduce(
    (grouped, { ownerId, value }) => grouped.set(ownerId, [...(grouped.get(ownerId) ?? []), value]),
    new Map<string, readonly string[]>(),
  );

/** Identifies one owner's values within grouped relations. */
export interface ReadOwnedValuesParams {
  readonly valuesByOwner: ValuesByOwner;
  readonly ownerId: string;
}

/** Treats a record without link rows as having no relations rather than unknown ones. */
export const readOwnedValues = ({
  valuesByOwner,
  ownerId,
}: ReadOwnedValuesParams): readonly string[] => valuesByOwner.get(ownerId) ?? NO_VALUES;
