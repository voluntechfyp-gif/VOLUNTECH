import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import {
  LayoutDashboard,
  HeartHandshake,
  Calendar,
  Award,
  User,
  PlusCircle,
  Users,
  QrCode,
  Megaphone,
  BarChart3,
  ShieldCheck,
  CheckCheck,
  Scale,
  Tag,
  TrendingUp,
  FileSpreadsheet,
  Settings,
  LogOut,
  HelpCircle,
  X,
} from 'lucide-react';

export const Sidebar = ({ mobileOpen, setMobileOpen }) => {
  const { role, logout } = useAuth();

  // Navigation configuration per role matching the UI mockups
  const getNavItems = () => {
    if (role === 'volunteer') {
      return [
        { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
        { label: 'Opportunities', path: '/student/opportunities', icon: HeartHandshake },
        { label: 'My Events', path: '/student/events', icon: Calendar },
        { label: 'Scan Attendance', path: '/student/scan', icon: QrCode },
        { label: 'Achievements', path: '/student/achievements', icon: Award },
        { label: 'My Profile', path: '/student/profile', icon: User },
      ];
    }

    if (role === 'ngo') {
      return [
        { label: 'Dashboard', path: '/ngo/dashboard', icon: LayoutDashboard },
        { label: 'Manage Events', path: '/ngo/events', icon: Calendar },
        { label: 'Create Event', path: '/ngo/create-event', icon: PlusCircle },
        { label: 'Applicants', path: '/ngo/applicants', icon: Users },
        { label: 'QR Attendance', path: '/ngo/attendance', icon: QrCode },
        { label: 'Roster & Hours', path: '/ngo/roster', icon: FileSpreadsheet },
        { label: 'Broadcasts', path: '/ngo/broadcasts', icon: Megaphone },
        { label: 'Analytics', path: '/ngo/analytics', icon: BarChart3 },
        { label: 'Settings & Documents', path: '/ngo/settings', icon: Settings },
      ];
    }

    // Default to UniversityAdmin / SystemAdmin
    return [
      { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'NGO Verification', path: '/admin/ngo-verification', icon: ShieldCheck },
      { label: 'Batch Approval', path: '/admin/batch-approval', icon: CheckCheck },
      { label: 'User Accounts', path: '/admin/users', icon: Users },
      { label: 'Disputes Queue', path: '/admin/disputes', icon: Scale },
      { label: 'Taxonomy & Tags', path: '/admin/taxonomy', icon: Tag },
      { label: 'Platform Analytics', path: '/admin/analytics', icon: TrendingUp },
    ];
  };

  const navItems = getNavItems();

  const handleLinkClick = () => {
    if (mobileOpen) setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-surface-900/40 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-surface-200/80 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-surface-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-lg shadow-sm shadow-brand-500/20">
              V
            </div>
            <div>
              <span className="font-extrabold text-base text-surface-900 tracking-tight">
                Volun<span className="text-brand-600">Tech</span>
              </span>
              <p className="text-[10px] uppercase font-bold text-surface-400 tracking-wider -mt-1">
                {role === 'volunteer'
                  ? 'Student Portal'
                  : role === 'ngo'
                  ? 'NGO Portal'
                  : 'University Portal'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-surface-400 hover:text-surface-700 hover:bg-surface-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={handleLinkClick}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 group',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                      : 'text-surface-600 hover:text-surface-900 hover:bg-surface-100'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive ? 'text-white' : 'text-surface-400 group-hover:text-surface-700'
                      )}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3.5 border-t border-surface-100 space-y-1">
          <a
            href="mailto:support@voluntech.org"
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-surface-500 hover:text-surface-900 hover:bg-surface-100 transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-surface-400" />
            <span>Help Center</span>
          </a>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
          >
            <LogOut className="w-4 h-4 text-rose-500" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
