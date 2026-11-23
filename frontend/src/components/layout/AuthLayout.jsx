import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-surface-50 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Header */}
      <div className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-base shadow-sm">
            V
          </div>
          <span className="font-extrabold text-lg text-surface-900 tracking-tight">
            Volun<span className="text-brand-600">Tech</span>
          </span>
        </Link>
        <span className="text-xs font-semibold text-surface-500">
          AI-Powered Volunteer Management Platform
        </span>
      </div>

      {/* Centered Content Card */}
      <div className="flex-1 flex items-center justify-center my-6 sm:my-10">
        <div className="w-full max-w-2xl flex justify-center">
          <Outlet />
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="max-w-5xl mx-auto w-full text-center text-xs text-surface-400">
        <p>© 2026 VOLUNTECH. Verified community volunteering for higher education institutions.</p>
      </div>
    </div>
  );
};
