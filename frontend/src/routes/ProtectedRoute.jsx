import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

/**
 * Route Guard enforcing authentication, account status, and role/permission authorization.
 *
 * @param {React.ReactNode} children - Target view component
 * @param {string[]|string} [allowedRoles] - List of authorized roles (e.g. ['volunteer'] or ['ngo'])
 * @param {string} [requiredPermission] - Optional specific boolean permission check on user profile
 * @param {boolean} [requireVerifiedNgo=false] - If true, requires NGO profile to be in 'Approved' status
 */
export const ProtectedRoute = ({
  children,
  allowedRoles = [],
  requiredPermission = null,
  requireVerifiedNgo = false,
}) => {
  const {
    isAuthenticated,
    loading,
    hasRole,
    hasPermission,
    isSuspended,
    isNgoApproved,
    user,
  } = useAuth();
  const location = useLocation();

  // 1. Initial authentication loading state
  if (loading) {
    return <LoadingSpinner fullPage message="Authenticating secure session..." />;
  }

  // 2. Unauthenticated -> Redirect to Login with return path
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Suspended account -> Redirect to dedicated suspension notice
  if (isSuspended) {
    return <Navigate to="/suspended" replace />;
  }

  // 4. Role Authorization check
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (roles.length > 0 && !hasRole(roles)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  // 5. Specific Permission check (e.g. canBatchApprove)
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  // 6. Approved NGO verification check (for event creation/publishing)
  if (requireVerifiedNgo && user?.role === 'NGO' && !isNgoApproved) {
    return <Navigate to="/ngo/pending-verification" replace />;
  }

  return children;
};
