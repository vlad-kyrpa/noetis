import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { routes } from '../../../routes';

/** `/calendar` opens the week, keeping any date and tags of the link. */
export function CalendarRedirect(): ReactElement {
  const { search } = useLocation();

  return <Navigate replace to={{ pathname: routes.calendar.week, search }} />;
}
