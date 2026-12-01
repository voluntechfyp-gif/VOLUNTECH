import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  XCircle,
  CheckCircle2,
  Award,
  Sparkles,
  CheckCheck,
  RefreshCw,
  MailOpen,
  Check,
  Trash2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../context/NotificationsContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { cn } from '../../utils/cn';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_FILTER_TABS,
  filterNotificationsList,
  formatNotificationRelativeTime,
} from '../../utils/notifications';

function getNotificationCardStyle(type) {
  switch (type) {
    case NOTIFICATION_TYPES.CANCELLATION:
      return {
        border: 'border-l-4 border-l-rose-500',
        iconBox: 'bg-rose-100 text-rose-600',
        badgeVariant: 'danger',
        label: 'Cancellation Alert',
        Icon: XCircle,
      };
    case NOTIFICATION_TYPES.REMINDER:
      return {
        border: 'border-l-4 border-l-amber-500',
        iconBox: 'bg-amber-100 text-amber-600',
        badgeVariant: 'warning',
        label: '24h Event Reminder',
        Icon: Calendar,
      };
    case NOTIFICATION_TYPES.ACHIEVEMENT:
      return {
        border: 'border-l-4 border-l-brand-600',
        iconBox: 'bg-brand-100 text-brand-600',
        badgeVariant: 'primary',
        label: 'Milestone Honor',
        Icon: Award,
      };
    case NOTIFICATION_TYPES.APPLICATION:
      return {
        border: 'border-l-4 border-l-emerald-500',
        iconBox: 'bg-emerald-100 text-emerald-600',
        badgeVariant: 'success',
        label: 'Application Status',
        Icon: CheckCircle2,
      };
    default:
      return {
        border: 'border-l-4 border-l-indigo-500',
        iconBox: 'bg-indigo-100 text-indigo-600',
        badgeVariant: 'info',
        label: 'Platform Notice',
        Icon: Sparkles,
      };
  }
}

/**
 * Full-Page In-App Notifications Center (VT-FE-22)
 * Matches UI/Notification.png with summary metrics, cancellation/reminder filters,
 * read/unread controls, and role-aware alert actions.
 */
export const NotificationsPage = () => {
  const { role } = useAuth();
  const {
    notifications,
    stats,
    loading,
    usingDemoData,
    markAsRead,
    toggleReadStatus,
    markAllAsRead,
    dismissNotification,
    simulateLiveAlert,
    refreshNotifications,
  } = useNotifications();

  const [activeFilter, setActiveFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const [preferences, setPreferences] = useState({
    reminders: true,
    cancellations: true,
    emailDigests: true,
  });

  const filteredNotifications = useMemo(
    () => filterNotificationsList(notifications, activeFilter),
    [notifications, activeFilter]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshNotifications();
    } finally {
      setRefreshing(false);
    }
  };

  const settingsRoute =
    role === 'volunteer'
      ? '/student/profile'
      : role === 'ngo'
      ? '/ngo/settings'
      : '/admin/batch-approval';

  const eventsRoute =
    role === 'volunteer'
      ? '/student/events'
      : role === 'ngo'
      ? '/ngo/events'
      : '/admin/batch-approval';

  return (
    <div className="space-y-6 pb-8">
      {/* ── Page Header & Top Controls (Matches UI/Notification.png) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
              <Bell className="w-6 h-6 text-brand-600" />
              <span>Notifications Center</span>
            </h1>
            {usingDemoData && (
              <Badge variant="neutral" size="sm">
                Demo Alerts
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Track event cancellations, 24-hour reminders, RSVP approvals, and milestone honors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            leftIcon={RefreshCw}
          >
            {refreshing ? 'Syncing...' : 'Refresh'}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={stats.unread === 0}
            onClick={markAllAsRead}
            leftIcon={CheckCheck}
          >
            Mark All As Read
          </Button>
        </div>
      </div>

      {/* ── 4 Summary Stat Cards (Matches UI/Notification.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Unread Alerts</span>
            {stats.unread > 0 && (
              <Badge variant="danger" size="sm">
                Action
              </Badge>
            )}
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {stats.unread}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Reminders (24h)</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {stats.reminder}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Cancellations</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-rose-700 tabular-nums">
            {stats.cancellation}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>RSVPs &amp; Badges</span>
            <Award className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-brand-700 tabular-nums">
            {stats.application + stats.achievement}
          </p>
        </Card>
      </div>

      {/* ── Main Content + Right Activity Sidebar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Category Filter Chips & Demo Live Alert Triggers */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {NOTIFICATION_FILTER_TABS.map((tab) => {
                const active = activeFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveFilter(tab.key)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors border',
                      active
                        ? 'bg-brand-600 text-white border-brand-600 shadow-2xs'
                        : 'bg-white text-surface-600 border-surface-200 hover:bg-surface-50'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => simulateLiveAlert(NOTIFICATION_TYPES.REMINDER)}
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800 transition-colors"
              >
                + Test Reminder
              </button>
              <button
                type="button"
                onClick={() => simulateLiveAlert(NOTIFICATION_TYPES.CANCELLATION)}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-bold text-rose-800 transition-colors"
              >
                + Test Cancellation
              </button>
            </div>
          </div>

          {/* Alerts List */}
          {filteredNotifications.length === 0 ? (
            <Card className="p-10 text-center bg-white border border-surface-200 rounded-2xl space-y-2">
              <Bell className="w-8 h-8 text-surface-300 mx-auto" />
              <p className="text-sm font-bold text-surface-800">
                No notifications match this filter
              </p>
              <p className="text-xs text-surface-500">
                Switch tabs or test real-time reminder/cancellation alerts above.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((item) => {
                const style = getNotificationCardStyle(item.type);
                const Icon = style.Icon;

                return (
                  <Card
                    key={item.id}
                    className={cn(
                      'p-4 sm:p-5 bg-white border border-surface-200 rounded-2xl shadow-xs transition-all',
                      style.border,
                      item.isRead ? 'opacity-80' : 'ring-1 ring-brand-100'
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          style.iconBox
                        )}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <h3
                              className={cn(
                                'text-sm leading-snug',
                                item.isRead
                                  ? 'font-bold text-surface-700'
                                  : 'font-extrabold text-surface-900'
                              )}
                            >
                              {item.title}
                            </h3>
                            <Badge variant={style.badgeVariant} size="sm">
                              {style.label}
                            </Badge>
                            {!item.isRead && (
                              <Badge variant="primary" size="sm" dot>
                                Unread
                              </Badge>
                            )}
                          </div>

                          <span className="text-[11px] font-medium text-surface-400 shrink-0">
                            {formatNotificationRelativeTime(item.createdAt)}
                          </span>
                        </div>

                        <p
                          className={cn(
                            'text-xs leading-relaxed',
                            item.type === NOTIFICATION_TYPES.CANCELLATION
                              ? 'text-rose-800 font-medium'
                              : 'text-surface-600'
                          )}
                        >
                          {item.message}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <div className="flex items-center gap-3">
                            {item.actionPath && (
                              <Link
                                to={item.actionPath}
                                onClick={() => markAsRead(item.id)}
                                className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-600 hover:underline"
                              >
                                <span>{item.actionLabel || 'Open Details'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleReadStatus(item.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-50 hover:bg-surface-100 border border-surface-200 text-[11px] font-bold text-surface-700 transition-colors"
                            >
                              {item.isRead ? (
                                <>
                                  <MailOpen className="w-3 h-3" />
                                  <span>Mark Unread</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Mark Read</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => dismissNotification(item.id)}
                              aria-label="Dismiss notification"
                              className="p-1.5 rounded-lg text-surface-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Preferences & Quick Actions */}
        <aside className="lg:col-span-4 space-y-5">
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-card space-y-4">
            <h2 className="text-sm font-extrabold text-surface-900">Alert Channels</h2>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="font-bold text-surface-800">24h Event Reminders</p>
                  <p className="text-[11px] text-surface-400">Cron &amp; Socket pre-shift alerts</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.reminders}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, reminders: e.target.checked }))
                  }
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="font-bold text-surface-800">Cancellation Broadcasts</p>
                  <p className="text-[11px] text-surface-400">Instant organizer cancellation notices</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.cancellations}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, cancellations: e.target.checked }))
                  }
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="font-bold text-surface-800">Email Mirror Alerts</p>
                  <p className="text-[11px] text-surface-400">Backup delivery via SMTP gateway</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.emailDigests}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, emailDigests: e.target.checked }))
                  }
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
              </label>
            </div>
          </Card>

          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-card space-y-3">
            <h2 className="text-sm font-extrabold text-surface-900">Quick Actions</h2>
            <div className="space-y-2 text-xs font-bold">
              <Link
                to={eventsRoute}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-50 hover:bg-surface-100 text-surface-800 transition-colors"
              >
                <span>View My Events Queue</span>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </Link>
              <Link
                to={settingsRoute}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-50 hover:bg-surface-100 text-surface-800 transition-colors"
              >
                <span>Portal Profile &amp; Settings</span>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default NotificationsPage;
