import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

/**
 * Route guard for public-only authentication views (e.g. Login, Register, Forgot Password).
 * Redirects already authenticated active users to their corresponding dashboard or return URL.
 */
export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, getHomeRoute, isSuspended } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullPage message="Checking active session..." />;
  }

  if (isAuthenticated) {
    if (isSuspended) {
      return <Navigate to="/suspended" replace />;
    }

    // Honor original requested destination if passed in location state
    const returnPath = location.state?.from?.pathname || getHomeRoute();
    return <Navigate to={returnPath} replace />;
  }

  return children;
};
