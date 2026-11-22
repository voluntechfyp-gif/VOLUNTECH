import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Home } from 'lucide-react';

export const NotFoundPage = () => {
  const { getHomeRoute } = useAuth();

  return (
    <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-3xl bg-brand-100 flex items-center justify-center text-brand-600 font-extrabold text-2xl mb-4">
        404
      </div>
      <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-xs text-surface-500 max-w-sm mb-6">
        The link you followed may be broken or the page may have been moved.
      </p>
      <Link to={getHomeRoute()} className="btn-primary">
        <Home className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
};
