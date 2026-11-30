import { z } from 'zod';
import { tagsQuerySchema } from '../../tags/tags-query-schema';
import type { ExpenseFilters } from '../types';

/** Validates the filters shared by the list and the summary, so both match the same records. */
export const expenseFiltersSchema: z.ZodType<ExpenseFilters> = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    tags: tagsQuerySchema.optional(),
    viewId: z.string().min(1).optional(),
    text: z.string().optional(),
  })
  .refine(
    ({ from, to }) => from === undefined || to === undefined || from.getTime() <= to.getTime(),
    { message: 'The start date must not be after the end date' },
  );
