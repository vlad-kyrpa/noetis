import { useOutletContext } from 'react-router-dom';
import type { ExpensesOutletContext } from '../types';

/** Typed access to what the expenses shell shares with its panels (views, search, reloads). */
export function useExpensesOutletContext(): ExpensesOutletContext {
  return useOutletContext<ExpensesOutletContext>();
}
