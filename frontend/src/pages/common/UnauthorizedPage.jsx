import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export const UnauthorizedPage = () => {
  const { getHomeRoute, role } = useAuth();

  return (
    <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-3xl bg-amber-100 flex items-center justify-center text-amber-600 mb-4">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight mb-2">
        Access Denied (403)
      </h1>
      <p className="text-xs text-surface-500 max-w-sm mb-2">
        Your current role (<strong>{role || 'Guest'}</strong>) does not have permission to view this resource.
      </p>
      <p className="text-xs text-surface-400 mb-6">
        Please contact your institutional administrator if you believe this is in error.
      </p>
      <Link to={getHomeRoute()} className="btn-primary">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Authorized Dashboard</span>
      </Link>
    </div>
  );
};
