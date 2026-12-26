import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isRouteAllowedForRole } from '../constants/roles';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

/**
 * Route guard for public-only authentication views (e.g. Login, Register, Forgot Password).
 * Redirects already authenticated active users to their corresponding dashboard or return URL.
 */
export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, getHomeRoute, isSuspended, role } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullPage message="Checking active session..." />;
  }

  if (isAuthenticated) {
    if (isSuspended) {
      return <Navigate to="/suspended" replace />;
    }

    // Honor original requested destination only if it belongs to the active role
    const requestedPath = location.state?.from?.pathname;
    const returnPath =
      requestedPath && isRouteAllowedForRole(requestedPath, role)
        ? requestedPath
        : getHomeRoute();
    return <Navigate to={returnPath} replace />;
  }

  return children;
};
