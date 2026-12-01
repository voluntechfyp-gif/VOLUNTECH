import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  XCircle,
  CheckCircle2,
  Award,
  Sparkles,
  CheckCheck,
  Check,
  MailOpen,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';
import {
  NOTIFICATION_TYPES,
  filterNotificationsList,
  formatNotificationRelativeTime,
} from '../../utils/notifications';

const DROPDOWN_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: NOTIFICATION_TYPES.CANCELLATION, label: 'Cancelled' },
  { key: NOTIFICATION_TYPES.REMINDER, label: 'Reminders' },
];

function getAlertVisualMeta(type) {
  switch (type) {
    case NOTIFICATION_TYPES.CANCELLATION:
      return {
        Icon: XCircle,
        iconBox: 'bg-rose-100 text-rose-600',
        borderAccent: 'border-l-rose-500',
        tagText: 'Cancelled',
        tagClass: 'bg-rose-100 text-rose-700',
      };
    case NOTIFICATION_TYPES.REMINDER:
      return {
        Icon: Calendar,
        iconBox: 'bg-amber-100 text-amber-600',
        borderAccent: 'border-l-amber-500',
        tagText: 'Reminder',
        tagClass: 'bg-amber-100 text-amber-800',
      };
    case NOTIFICATION_TYPES.ACHIEVEMENT:
      return {
        Icon: Award,
        iconBox: 'bg-brand-100 text-brand-600',
        borderAccent: 'border-l-brand-500',
        tagText: 'Honor',
        tagClass: 'bg-brand-100 text-brand-700',
      };
    case NOTIFICATION_TYPES.APPLICATION:
      return {
        Icon: CheckCircle2,
        iconBox: 'bg-emerald-100 text-emerald-600',
        borderAccent: 'border-l-emerald-500',
        tagText: 'RSVP',
        tagClass: 'bg-emerald-100 text-emerald-700',
      };
    default:
      return {
        Icon: Sparkles,
        iconBox: 'bg-indigo-100 text-indigo-600',
        borderAccent: 'border-l-indigo-500',
        tagText: 'System',
        tagClass: 'bg-indigo-100 text-indigo-700',
      };
  }
}

/**
 * Interactive Notification Bell & Dropdown Center for Dashboard Topbar (VT-FE-22)
 */
export const NotificationsBell = () => {
  const { role } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    toggleReadStatus,
    markAllAsRead,
    dismissNotification,
  } = useNotifications();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const notificationsCenterRoute =
    role === 'volunteer'
      ? '/student/notifications'
      : role === 'ngo'
      ? '/ngo/notifications'
      : '/admin/notifications';

  const visibleItems = useMemo(
    () => filterNotificationsList(notifications, activeTab).slice(0, 6),
    [notifications, activeTab]
  );

  const hasUrgentCancellation = notifications.some(
    (n) => !n.isRead && n.type === NOTIFICATION_TYPES.CANCELLATION
  );

  return (
    <div className="relative">
      {/* Bell Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`View notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className={cn(
          'relative p-2 rounded-xl transition-colors',
          open
            ? 'bg-brand-50 text-brand-700'
            : 'text-surface-500 hover:text-surface-900 hover:bg-surface-100'
        )}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className={cn(
              'absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black text-white flex items-center justify-center ring-2 ring-white tabular-nums',
              hasUrgentCancellation ? 'bg-rose-600' : 'bg-brand-600'
            )}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            role="region"
            aria-label="In-app notifications panel"
            className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[390px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl border border-surface-200 shadow-dropdown z-40 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-surface-100 bg-surface-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-surface-900">Notifications</h3>
                {unreadCount > 0 && (
                  <Badge variant={hasUrgentCancellation ? 'danger' : 'primary'} size="sm">
                    {unreadCount} unread
                  </Badge>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="px-4 py-2 border-b border-surface-100 flex items-center gap-1.5 overflow-x-auto bg-white">
              {DROPDOWN_TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors',
                      active
                        ? 'bg-brand-600 text-white'
                        : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Notification List */}
            <div className="max-h-80 overflow-y-auto divide-y divide-surface-100">
              {visibleItems.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-1.5">
                  <Bell className="w-6 h-6 text-surface-300 mx-auto" />
                  <p className="text-xs font-bold text-surface-700">No alerts in this filter</p>
                  <p className="text-[11px] text-surface-400">
                    You&apos;re all caught up on reminders and event updates.
                  </p>
                </div>
              ) : (
                visibleItems.map((item) => {
                  const meta = getAlertVisualMeta(item.type);
                  const Icon = meta.Icon;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'p-3.5 border-l-4 transition-colors',
                        meta.borderAccent,
                        item.isRead ? 'bg-white opacity-80' : 'bg-brand-50/35'
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                            meta.iconBox
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={cn(
                                'text-xs leading-snug line-clamp-2',
                                item.isRead
                                  ? 'font-semibold text-surface-700'
                                  : 'font-extrabold text-surface-900'
                              )}
                            >
                              {item.title}
                            </p>
                            {!item.isRead && (
                              <span
                                title="Unread notification"
                                className="w-2 h-2 rounded-full bg-brand-600 shrink-0 mt-1"
                              />
                            )}
                          </div>

                          <p className="text-[11px] text-surface-500 leading-relaxed line-clamp-2">
                            {item.message}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  'px-1.5 py-0.5 rounded-md font-bold',
                                  meta.tagClass
                                )}
                              >
                                {meta.tagText}
                              </span>
                              <span className="text-surface-400 font-medium">
                                {formatNotificationRelativeTime(item.createdAt)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {item.actionPath && (
                                <Link
                                  to={item.actionPath}
                                  onClick={() => {
                                    markAsRead(item.id);
                                    setOpen(false);
                                  }}
                                  className="font-bold text-brand-600 hover:underline"
                                >
                                  {item.actionLabel || 'Open'}
                                </Link>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleReadStatus(item.id)}
                                title={item.isRead ? 'Mark as unread' : 'Mark as read'}
                                className="p-1 rounded-md text-surface-400 hover:text-brand-700 hover:bg-surface-100 transition-colors"
                              >
                                {item.isRead ? (
                                  <MailOpen className="w-3 h-3" />
                                ) : (
                                  <Check className="w-3 h-3" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => dismissNotification(item.id)}
                                title="Dismiss alert"
                                className="p-1 rounded-md text-surface-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-surface-100 bg-surface-50/70 flex items-center justify-between">
              <span className="text-[11px] font-medium text-surface-500">
                {notifications.length} active alert{notifications.length === 1 ? '' : 's'}
              </span>
              <Link
                to={notificationsCenterRoute}
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-600 hover:text-brand-700"
              >
                <span>Open Notifications Center</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationsBell;
