import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, defaultRouteForRole } from './AuthContext';
import type { Role } from '@/types';

interface Props {
  roles?: Role[];
}

// Route guard. If unauthenticated, send to /login. If authenticated but the
// role is not in `roles`, send to the user's natural dashboard.
//
// IMPORTANT: this guard is purely for UX — the backend re-validates the JWT,
// role, tenant and ownership on EVERY request, so a tampered frontend cannot
// bypass authorization.
export function ProtectedRoute({ roles }: Props) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={defaultRouteForRole(user.role, user.companyId)} replace />;
  }

  return <Outlet />;
}
