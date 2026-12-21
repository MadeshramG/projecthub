import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_DASHBOARD_HOME } from '../utils/constants';
import { PageLoader } from '../components/ui/LoadingSkeleton';

export function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_HOME[user.role] || '/'} replace />;
  }

  return children;
}

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <PageLoader label="Loading..." />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_DASHBOARD_HOME[user.role] || '/'} replace />;
  }

  return children;
}
