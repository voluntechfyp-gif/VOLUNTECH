import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { useAuth } from '../hooks/useAuth';
import { rsvpApi } from '../api/rsvp';
import { universityApi } from '../api/university';
import { adminApi } from '../api/admin';
import { ngoApi } from '../api/ngo';
import {
  connectSocket,
  joinEventRooms,
  leaveEventRooms,
} from '../api/socket';
import {
  NOTIFICATION_TYPES,
  DEMO_NOTIFICATIONS_BY_ROLE,
  synthesizeStudentNotifications,
  normalizeSocketAlertNotification,
  resolveNotificationsState,
  computeNotificationStats,
} from '../utils/notifications';

const NotificationsContext = createContext(null);

function readStorageArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorageArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / privacy restrictions
  }
}

/**
 * Shared In-App Notifications Store (VT-FE-22)
 * Keeps Topbar Bell dropdown & Notification Center page synchronized in real time,
 * listens to Socket.io event:cancelled and event:reminder pushes, and persists
 * read/unread state cleanly per user in localStorage.
 */
export const NotificationsProvider = ({ children }) => {
  const { user, profile, role } = useAuth();

  const userScopeKey = String(user?._id || role || 'guest');
  const readStorageKey = `vt_notif_read_${userScopeKey}`;
  const dismissedStorageKey = `vt_notif_dismissed_${userScopeKey}`;

  const [rawNotifications, setRawNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => readStorageArray(readStorageKey));
  const [dismissedIds, setDismissedIds] = useState(() =>
    readStorageArray(dismissedStorageKey)
  );
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [socketRoomIds, setSocketRoomIds] = useState([]);

  const getDemoFallback = useCallback(() => {
    if (role === 'ngo' || role === 'NGO') return DEMO_NOTIFICATIONS_BY_ROLE.ngo;
    if (
      role === 'university_admin' ||
      role === 'system_admin' ||
      role === 'UniversityAdmin' ||
      role === 'SystemAdmin'
    ) {
      return DEMO_NOTIFICATIONS_BY_ROLE.admin;
    }
    return DEMO_NOTIFICATIONS_BY_ROLE.volunteer;
  }, [role]);

  const fetchNotifications = useCallback(async () => {
    if (role === 'volunteer' || role === 'Student') {
      try {
        const res = await rsvpApi.getMyApplications();
        if (res?.success && Array.isArray(res.data)) {
          const acceptedEventIds = res.data
            .filter((r) => r.status === 'Accepted' && r.eventId?._id)
            .map((r) => String(r.eventId._id));

          const synthesized = synthesizeStudentNotifications({
            rsvps: res.data,
            profile,
          });
          if (synthesized.length > 0) {
            return {
              list: synthesized,
              roomIds: acceptedEventIds,
              isDemo: false,
            };
          }
        }
      } catch {
        // fall through to demo notifications
      }
      return {
        list: DEMO_NOTIFICATIONS_BY_ROLE.volunteer,
        roomIds: [],
        isDemo: true,
      };
    }

    if (role === 'ngo' || role === 'NGO') {
      try {
        const statsRes = await ngoApi.getDashboardStats();
        if (statsRes?.success && statsRes.data) {
          const pendingApprovals = statsRes.data.hours?.recordsPendingApproval || 0;
          const published = statsRes.data.events?.published || 0;
          const generated = [];
          if (published > 0) {
            generated.push({
              id: `ngo-live-active-${published}`,
              type: NOTIFICATION_TYPES.REMINDER,
              urgent: false,
              title: `${published} Active Published Event${published > 1 ? 's' : ''}`,
              message: 'Open QR Attendance station before volunteer check-in windows open.',
              createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
              actionLabel: 'Open QR Screen',
              actionPath: '/ngo/attendance',
            });
          }
          if (pendingApprovals > 0) {
            generated.push({
              id: `ngo-live-pending-${pendingApprovals}`,
              type: NOTIFICATION_TYPES.SYSTEM,
              urgent: false,
              title: `${pendingApprovals} Hours Logs Awaiting University Approval`,
              message: 'Students will receive verified hours and badges once universities approve.',
              createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
              actionLabel: 'View Analytics',
              actionPath: '/ngo/analytics',
            });
          }
          if (generated.length > 0) {
            return { list: generated, roomIds: [], isDemo: false };
          }
        }
      } catch {
        // fall through
      }
      return {
        list: DEMO_NOTIFICATIONS_BY_ROLE.ngo,
        roomIds: [],
        isDemo: true,
      };
    }

    // Admin / UniversityAdmin role
    try {
      const [approvalsRes, ngosRes] = await Promise.allSettled([
        universityApi.getApprovals({ status: 'Pending', limit: 3 }),
        adminApi.getPendingNgos(),
      ]);

      const adminAlerts = [];
      if (
        approvalsRes.status === 'fulfilled' &&
        approvalsRes.value?.success &&
        typeof approvalsRes.value?.data?.total === 'number' &&
        approvalsRes.value.data.total > 0
      ) {
        adminAlerts.push({
          id: `adm-pending-hours-${approvalsRes.value.data.total}`,
          type: NOTIFICATION_TYPES.REMINDER,
          urgent: true,
          title: `${approvalsRes.value.data.total} Attendance Logs Awaiting Batch Approval`,
          message: 'Select verified student attendance rows to credit portfolios and evaluate badges.',
          createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          actionLabel: 'Open Batch Approval',
          actionPath: '/admin/batch-approval',
        });
      }
      if (
        ngosRes.status === 'fulfilled' &&
        ngosRes.value?.success &&
        Array.isArray(ngosRes.value.data) &&
        ngosRes.value.data.length > 0
      ) {
        adminAlerts.push({
          id: `adm-pending-ngos-${ngosRes.value.data.length}`,
          type: NOTIFICATION_TYPES.APPLICATION,
          urgent: false,
          title: `${ngosRes.value.data.length} Pending NGO Accreditation Requests`,
          message: 'Review submitted registration certificates before enabling NGO event publishing.',
          createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
          actionLabel: 'Review NGO Queue',
          actionPath: '/admin/ngo-verification',
        });
      }

      if (adminAlerts.length > 0) {
        return { list: adminAlerts, roomIds: [], isDemo: false };
      }
    } catch {
      // fall through
    }

    return {
      list: getDemoFallback(),
      roomIds: [],
      isDemo: true,
    };
  }, [role, profile, getDemoFallback]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const result = await fetchNotifications();
      if (!active) return;

      setRawNotifications((prev) => {
        const socketItems = prev.filter((item) => String(item.id).startsWith('sock-') || String(item.id).startsWith('sim-'));
        return [...socketItems, ...result.list];
      });
      setSocketRoomIds(result.roomIds);
      setUsingDemoData(result.isDemo);
      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [fetchNotifications]);

  // Listen for live Socket.io event:cancelled and event:reminder broadcasts
  useEffect(() => {
    const s = connectSocket();

    if (socketRoomIds.length > 0) {
      joinEventRooms(socketRoomIds);
    }

    const onCancelled = (payload) => {
      const alertItem = normalizeSocketAlertNotification('event:cancelled', payload);
      if (alertItem) {
        setRawNotifications((prev) => [alertItem, ...prev]);
      }
    };

    const onReminder = (payload) => {
      const alertItem = normalizeSocketAlertNotification('event:reminder', payload);
      if (alertItem) {
        setRawNotifications((prev) => [alertItem, ...prev]);
      }
    };

    s.on('event:cancelled', onCancelled);
    s.on('event:reminder', onReminder);

    return () => {
      s.off('event:cancelled', onCancelled);
      s.off('event:reminder', onReminder);
      if (socketRoomIds.length > 0) {
        leaveEventRooms(socketRoomIds);
      }
    };
  }, [socketRoomIds]);

  const notifications = useMemo(
    () => resolveNotificationsState(rawNotifications, readIds, dismissedIds),
    [rawNotifications, readIds, dismissedIds]
  );

  const stats = useMemo(
    () => computeNotificationStats(notifications),
    [notifications]
  );

  const markAsRead = useCallback(
    (id) => {
      const cleanId = String(id);
      setReadIds((prev) => {
        if (prev.includes(cleanId)) return prev;
        const next = [...prev, cleanId];
        writeStorageArray(readStorageKey, next);
        return next;
      });
    },
    [readStorageKey]
  );

  const markAsUnread = useCallback(
    (id) => {
      const cleanId = String(id);
      setReadIds((prev) => {
        const next = prev.filter((item) => item !== cleanId);
        writeStorageArray(readStorageKey, next);
        return next;
      });
    },
    [readStorageKey]
  );

  const toggleReadStatus = useCallback(
    (id) => {
      const cleanId = String(id);
      setReadIds((prev) => {
        const exists = prev.includes(cleanId);
        const next = exists
          ? prev.filter((item) => item !== cleanId)
          : [...prev, cleanId];
        writeStorageArray(readStorageKey, next);
        return next;
      });
    },
    [readStorageKey]
  );

  const markAllAsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      writeStorageArray(readStorageKey, merged);
      return merged;
    });
  }, [notifications, readStorageKey]);

  const dismissNotification = useCallback(
    (id) => {
      const cleanId = String(id);
      setDismissedIds((prev) => {
        if (prev.includes(cleanId)) return prev;
        const next = [...prev, cleanId];
        writeStorageArray(dismissedStorageKey, next);
        return next;
      });
    },
    [dismissedStorageKey]
  );

  const simulateLiveAlert = useCallback((kind = NOTIFICATION_TYPES.CANCELLATION) => {
    const now = Date.now();
    const item =
      kind === NOTIFICATION_TYPES.REMINDER
        ? {
            id: `sim-rem-${now}`,
            type: NOTIFICATION_TYPES.REMINDER,
            urgent: true,
            title: 'Live 24h Event Reminder: Tree Plantation Drive',
            message: 'Starts tomorrow at 09:00 AM at Trail 5 Parking Area, Islamabad.',
            createdAt: new Date(now).toISOString(),
            actionLabel: 'Open QR Scanner',
            actionPath: '/student/scan',
          }
        : {
            id: `sim-cancel-${now}`,
            type: NOTIFICATION_TYPES.CANCELLATION,
            urgent: true,
            title: 'Live Cancellation Alert: Evening Literacy Camp',
            message: 'This event has been cancelled by the organizing NGO due to weather advisory.',
            createdAt: new Date(now).toISOString(),
            actionLabel: 'Browse Alternatives',
            actionPath: '/student/opportunities',
          };

    setRawNotifications((prev) => [item, ...prev]);
  }, []);

  const refreshNotifications = useCallback(async () => {
    const result = await fetchNotifications();
    setRawNotifications((prev) => {
      const socketItems = prev.filter(
        (item) => String(item.id).startsWith('sock-') || String(item.id).startsWith('sim-')
      );
      return [...socketItems, ...result.list];
    });
    setSocketRoomIds(result.roomIds);
    setUsingDemoData(result.isDemo);
  }, [fetchNotifications]);

  const value = useMemo(
    () => ({
      notifications,
      stats,
      unreadCount: stats.unread,
      loading,
      usingDemoData,
      markAsRead,
      markAsUnread,
      toggleReadStatus,
      markAllAsRead,
      dismissNotification,
      simulateLiveAlert,
      refreshNotifications,
    }),
    [
      notifications,
      stats,
      loading,
      usingDemoData,
      markAsRead,
      markAsUnread,
      toggleReadStatus,
      markAllAsRead,
      dismissNotification,
      simulateLiveAlert,
      refreshNotifications,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return ctx;
};
