import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Menu, Search, Settings, LogOut } from 'lucide-react';
import { Badge } from '../ui/Badge';
import NotificationsBell from './NotificationsBell';

export const Topbar = ({ setMobileOpen }) => {
  const { user, role, logout } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const settingsPath =
    role === 'volunteer'
      ? '/student/profile'
      : role === 'ngo'
      ? '/ngo/settings'
      : '/admin/batch-approval';

  return (
    <header className="h-16 bg-white border-b border-surface-200/80 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
      {/* Left: Mobile hamburger & Search bar */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded-xl text-surface-500 hover:text-surface-900 hover:bg-surface-100 transition-colors"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full hidden sm:block">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            placeholder="Quick search opportunities, events, NGOs..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-surface-100/80 border border-transparent hover:border-surface-200 rounded-xl focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all placeholder:text-surface-400"
          />
        </div>
      </div>

      {/* Right: Actions & User Menu */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* In-App Notifications Center Bell Dropdown */}
        <NotificationsBell />

        {/* Quick Settings */}
        <Link
          to={settingsPath}
          className="p-2 rounded-xl text-surface-500 hover:text-surface-900 hover:bg-surface-100 transition-colors hidden sm:block"
          aria-label="Settings"
        >
          <Settings className="w-4 h-4" />
        </Link>

        {/* User Pill / Dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl hover:bg-surface-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-xs uppercase shadow-sm">
              {user?.name ? user.name.charAt(0) : 'U'}
            </div>
            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-surface-800 leading-tight">
                {user?.name || 'VolunTech User'}
              </p>
              <Badge variant="primary" size="sm" className="mt-0.5 text-[9px] py-0 px-1.5">
                {role}
              </Badge>
            </div>
          </button>

          {/* User Dropdown Menu */}
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-surface-200 shadow-dropdown py-1.5 z-40 text-xs">
                <div className="px-3.5 py-2 border-b border-surface-100">
                  <p className="font-bold text-surface-900">{user?.name}</p>
                  <p className="text-surface-500 truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 hover:bg-rose-50 text-left font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
