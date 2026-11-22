import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

/**
 * Route guard for public-only routes (e.g. Login, Register).
 * Redirects already authenticated users to their corresponding dashboard.
 */
export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, getHomeRoute } = useAuth();

  if (loading) {
    return <LoadingSpinner fullPage message="Verifying session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={getHomeRoute()} replace />;
  }

  return children;
};
