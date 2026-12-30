import type { ReactElement, ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { routes } from '../../../routes';
import { AuthStatus } from '../context/types';
import { useAuth } from '../context/useAuth';
import { createRedirectState } from './redirect-target';
import { SessionPending, SessionUnavailable } from './SessionNotice';

// Lets the route table wrap the guarded routes in providers that need a signed-in user.
interface RequireAuthProps {
  // What signed-in users get; the nested route by default.
  readonly children?: ReactNode;
}

// Guards protected routes; because the session emits `Expired` on any failed refresh, a page
// whose request loses the session is redirected here without per-call redirect logic.
export function RequireAuth({ children = <Outlet /> }: RequireAuthProps): ReactElement {
  const { retry, status } = useAuth();
  const location = useLocation();

  const views: Readonly<Record<AuthStatus, () => ReactElement>> = {
    [AuthStatus.Checking]: () => <SessionPending />,
    [AuthStatus.Authenticated]: () => <>{children}</>,
    [AuthStatus.Unauthenticated]: () => (
      <Navigate replace state={createRedirectState(location)} to={routes.login} />
    ),
    [AuthStatus.Unavailable]: () => <SessionUnavailable onRetry={() => void retry()} />,
  };

  return views[status]();
}
