import { z } from 'zod';
import { tagsQuerySchema } from '../../tags/tags-query-schema';
import { listCursorSchema } from '../../common/utils/list-pagination';
import type { ExpenseFilters, ExpenseListQuery } from '../types';

/** The filter parameters shared by the list and the summary, so both match the same records. */
const filterShape = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  tags: tagsQuerySchema.optional(),
  viewId: z.string().min(1).optional(),
  text: z.string().optional(),
};

/** A range must not end before it starts. */
const isOrderedRange = ({ from, to }: ExpenseFilters): boolean =>
  from === undefined || to === undefined || from.getTime() <= to.getTime();

const RANGE_ISSUE = { message: 'The start date must not be after the end date' };

/** Validates the filters of the summary, which always totals every page. */
export const expenseFiltersSchema: z.ZodType<ExpenseFilters> = z
  .object(filterShape)
  .refine(isOrderedRange, RANGE_ISSUE);

/** Validates one list request: the shared filters plus the page position. */
export const expenseListQuerySchema: z.ZodType<ExpenseListQuery> = z
  .object({ ...filterShape, cursor: listCursorSchema.optional() })
  .refine(isOrderedRange, RANGE_ISSUE);
