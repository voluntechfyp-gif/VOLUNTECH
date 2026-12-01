/**
 * Pure Utilities for In-App Notifications Center (VT-FE-22)
 * Synthesizes cancellation, 24h reminder, RSVP approval, and milestone badge
 * alerts from live API/Socket payloads, manages read/unread state, and
 * supplies role-aware offline demo alerts.
 */

export const NOTIFICATION_TYPES = {
  CANCELLATION: 'cancellation',
  REMINDER: 'reminder',
  APPLICATION: 'application',
  ACHIEVEMENT: 'achievement',
  SYSTEM: 'system',
};

export const NOTIFICATION_FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: NOTIFICATION_TYPES.CANCELLATION, label: 'Cancellations' },
  { key: NOTIFICATION_TYPES.REMINDER, label: 'Reminders' },
  { key: NOTIFICATION_TYPES.APPLICATION, label: 'Applications' },
  { key: NOTIFICATION_TYPES.ACHIEVEMENT, label: 'Achievements' },
];

export const DEMO_NOTIFICATIONS_BY_ROLE = {
  volunteer: [
    {
      id: 'demo-notif-rem-1',
      type: NOTIFICATION_TYPES.REMINDER,
      urgent: true,
      title: 'Upcoming Event Reminder (Starts Tomorrow)',
      message:
        'Community Coding Bootcamp starts in 24 hours at Tech Hub, Islamabad. Ensure GPS & QR scanner access is ready.',
      createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      actionLabel: 'Open QR Scanner',
      actionPath: '/student/scan',
    },
    {
      id: 'demo-notif-app-1',
      type: NOTIFICATION_TYPES.APPLICATION,
      urgent: false,
      title: 'Application Approved',
      message:
        'Your RSVP application for STEM Youth Mentorship Program has been accepted by Edhi Foundation.',
      createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
      actionLabel: 'View My Events',
      actionPath: '/student/events',
    },
    {
      id: 'demo-notif-cancel-1',
      type: NOTIFICATION_TYPES.CANCELLATION,
      urgent: true,
      title: 'Event Cancelled: Weekend Awareness Workshop',
      message:
        'This event has been cancelled by the organizing NGO due to venue maintenance. No hours were deducted.',
      createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      actionLabel: 'Browse Alternatives',
      actionPath: '/student/opportunities',
    },
    {
      id: 'demo-notif-ach-1',
      type: NOTIFICATION_TYPES.ACHIEVEMENT,
      urgent: false,
      title: 'New Badge Unlocked: Bronze Impact (50h)',
      message:
        'Congratulations! You surpassed 50 approved volunteer hours and unlocked your Bronze milestone badge.',
      createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      actionLabel: 'View Achievements',
      actionPath: '/student/achievements',
    },
  ],
  ngo: [
    {
      id: 'demo-ngo-notif-1',
      type: NOTIFICATION_TYPES.REMINDER,
      urgent: true,
      title: '24h Pre-Event Check-In Reminder',
      message:
        'Urban Forest Revitalization starts in 24 hours with 32 accepted volunteers. Launch QR projector 15 minutes early.',
      createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      actionLabel: 'Launch QR Screen',
      actionPath: '/ngo/attendance',
    },
    {
      id: 'demo-ngo-notif-2',
      type: NOTIFICATION_TYPES.APPLICATION,
      urgent: false,
      title: '6 New Student Applications Awaiting Review',
      message:
        'Students from NUST and FAST applied to your upcoming weekend mentoring camp.',
      createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      actionLabel: 'Review Applicants',
      actionPath: '/ngo/applicants',
    },
    {
      id: 'demo-ngo-notif-3',
      type: NOTIFICATION_TYPES.CANCELLATION,
      urgent: true,
      title: 'Cancellation Notice Dispatched',
      message:
        'Email & Socket cancellation alerts were delivered to accepted attendees for Monsoon Relief Drive.',
      createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
      actionLabel: 'Manage Events',
      actionPath: '/ngo/events',
    },
  ],
  admin: [
    {
      id: 'demo-adm-notif-1',
      type: NOTIFICATION_TYPES.SYSTEM,
      urgent: true,
      title: 'Manual Override Duration Anomaly Flagged',
      message:
        '14 manual override records deviate from scheduled shift hours. Review in Batch Approval or Dispute Resolution.',
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      actionLabel: 'Open Batch Approval',
      actionPath: '/admin/batch-approval',
    },
    {
      id: 'demo-adm-notif-2',
      type: NOTIFICATION_TYPES.REMINDER,
      urgent: false,
      title: 'Pending Institutional Hour Approvals',
      message:
        'Student service logs from weekend campaigns are queued for institutional approval & badge evaluation.',
      createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      actionLabel: 'Review Queue',
      actionPath: '/admin/batch-approval',
    },
    {
      id: 'demo-adm-notif-3',
      type: NOTIFICATION_TYPES.APPLICATION,
      urgent: false,
      title: 'New NGO Accreditation Documents Submitted',
      message:
        'GreenEarth Initiative uploaded official tax exemption & society registration certificates.',
      createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
      actionLabel: 'Review NGO Queue',
      actionPath: '/admin/ngo-verification',
    },
  ],
};

/**
 * Formats relative timestamps cleanly ("Just now", "15m ago", "2h ago", "3d ago").
 */
export function formatNotificationRelativeTime(isoDate, nowMs = Date.now()) {
  if (!isoDate) return 'Recently';
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return 'Recently';

  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(parsed).toLocaleDateString();
}

/**
 * Derives deterministic cancellation, 24h reminder, RSVP status, and milestone badge
 * notifications from live student RSVPs and StudentProfile.
 */
export function synthesizeStudentNotifications({
  rsvps = [],
  profile = null,
  nowMs = Date.now(),
} = {}) {
  const alerts = [];

  for (const rsvp of rsvps || []) {
    const event = rsvp.eventId && typeof rsvp.eventId === 'object' ? rsvp.eventId : null;
    if (!event) continue;

    const rsvpId = String(rsvp._id || event._id);
    const title = event.title || 'Volunteering Initiative';
    const city = event.location?.city || 'Venue';

    if (event.status === 'Cancelled') {
      alerts.push({
        id: `rsvp-cancel-${rsvpId}`,
        type: NOTIFICATION_TYPES.CANCELLATION,
        urgent: true,
        eventId: String(event._id),
        title: `Event Cancelled: ${title}`,
        message: `The organizer cancelled "${title}". No volunteer hours were deducted.`,
        createdAt: rsvp.updatedAt || event.updatedAt || new Date(nowMs).toISOString(),
        actionLabel: 'Browse Alternatives',
        actionPath: '/student/opportunities',
      });
      continue;
    }

    if (rsvp.status === 'Accepted') {
      const startMs = event.startDate ? new Date(event.startDate).getTime() : NaN;
      const hoursUntilStart = !Number.isNaN(startMs)
        ? (startMs - nowMs) / 3600000
        : NaN;

      if (hoursUntilStart > -2 && hoursUntilStart <= 48) {
        alerts.push({
          id: `rsvp-rem-${rsvpId}`,
          type: NOTIFICATION_TYPES.REMINDER,
          urgent: hoursUntilStart <= 24,
          eventId: String(event._id),
          title: `Upcoming Event Reminder: ${title}`,
          message:
            hoursUntilStart <= 0
              ? `"${title}" is happening now in ${city}. Open QR scanner to check in.`
              : `Starts in ${Math.max(1, Math.round(hoursUntilStart))} hours at ${city}.`,
          createdAt: new Date(nowMs - 30 * 60 * 1000).toISOString(),
          actionLabel: 'Open QR Scanner',
          actionPath: `/student/scan/${event._id}`,
        });
      }

      alerts.push({
        id: `rsvp-acc-${rsvpId}`,
        type: NOTIFICATION_TYPES.APPLICATION,
        urgent: false,
        eventId: String(event._id),
        title: `Application Approved: ${title}`,
        message: `Your spot is confirmed for "${title}" (${city}).`,
        createdAt: rsvp.updatedAt || rsvp.appliedAt || new Date(nowMs - 3600000).toISOString(),
        actionLabel: 'View Event',
        actionPath: `/student/events/details/${event._id}`,
      });
    } else if (rsvp.status === 'Rejected') {
      alerts.push({
        id: `rsvp-rej-${rsvpId}`,
        type: NOTIFICATION_TYPES.APPLICATION,
        urgent: false,
        eventId: String(event._id),
        title: `Application Closed: ${title}`,
        message: `Your RSVP for "${title}" was not selected this time. Explore other nearby events.`,
        createdAt: rsvp.updatedAt || rsvp.appliedAt || new Date(nowMs - 7200000).toISOString(),
        actionLabel: 'Discover Events',
        actionPath: '/student/opportunities',
      });
    }
  }

  for (const badge of profile?.badges || []) {
    if (!badge?.name) continue;
    alerts.push({
      id: `badge-${badge.name}`,
      type: NOTIFICATION_TYPES.ACHIEVEMENT,
      urgent: false,
      title: `Milestone Badge Unlocked: ${badge.name} (${badge.hoursThreshold || 50}h)`,
      message: `Congratulations! Your verified community service unlocked the ${badge.name} honor.`,
      createdAt: badge.awardedAt || new Date(nowMs - 24 * 3600000).toISOString(),
      actionLabel: 'View Transcript & Badges',
      actionPath: '/student/achievements',
    });
  }

  return alerts;
}

/**
 * Converts live backend Socket.io event:cancelled or event:reminder payloads
 * into in-app notification items.
 */
export function normalizeSocketAlertNotification(eventName, payload = {}, nowMs = Date.now()) {
  const eventId = payload.eventId ? String(payload.eventId) : null;
  const titleText = payload.title || 'Volunteering Event';

  if (eventName === 'event:cancelled') {
    return {
      id: `sock-cancel-${eventId || nowMs}`,
      type: NOTIFICATION_TYPES.CANCELLATION,
      urgent: true,
      eventId,
      title: `Event Cancelled: ${titleText}`,
      message: payload.message || 'This event has been cancelled by the organizing NGO.',
      createdAt: payload.cancelledAt || new Date(nowMs).toISOString(),
      actionLabel: 'Browse Alternatives',
      actionPath: '/student/opportunities',
    };
  }

  if (eventName === 'event:reminder') {
    return {
      id: `sock-rem-${eventId || nowMs}`,
      type: NOTIFICATION_TYPES.REMINDER,
      urgent: true,
      eventId,
      title: `24h Event Reminder: ${titleText}`,
      message: payload.message || 'This event starts in approximately 24 hours.',
      createdAt: new Date(nowMs).toISOString(),
      actionLabel: 'Open QR Scanner',
      actionPath: eventId ? `/student/scan/${eventId}` : '/student/scan',
    };
  }

  return null;
}

/**
 * Merges incoming notification lists by ID, applying persisted read/dismissed IDs
 * and sorting unread & urgent alerts first, then newest first.
 */
export function resolveNotificationsState(
  rawNotifications = [],
  readIds = [],
  dismissedIds = []
) {
  const readSet = new Set((readIds || []).map(String));
  const dismissedSet = new Set((dismissedIds || []).map(String));
  const map = new Map();

  for (const item of rawNotifications || []) {
    if (!item?.id || dismissedSet.has(String(item.id))) continue;
    const idStr = String(item.id);
    map.set(idStr, {
      ...item,
      id: idStr,
      isRead: readSet.has(idStr),
    });
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.isRead !== b.isRead) return Number(a.isRead) - Number(b.isRead);
    const tA = new Date(a.createdAt || 0).getTime() || 0;
    const tB = new Date(b.createdAt || 0).getTime() || 0;
    return tB - tA;
  });
}

/**
 * Computes unread & category breakdown counts for Notification Bell & Summary Cards.
 */
export function computeNotificationStats(notifications = []) {
  return notifications.reduce(
    (acc, n) => {
      acc.total += 1;
      if (!n.isRead) acc.unread += 1;
      if (n.type === NOTIFICATION_TYPES.CANCELLATION) acc.cancellation += 1;
      else if (n.type === NOTIFICATION_TYPES.REMINDER) acc.reminder += 1;
      else if (n.type === NOTIFICATION_TYPES.APPLICATION) acc.application += 1;
      else if (n.type === NOTIFICATION_TYPES.ACHIEVEMENT) acc.achievement += 1;
      else acc.system += 1;
      return acc;
    },
    {
      total: 0,
      unread: 0,
      cancellation: 0,
      reminder: 0,
      application: 0,
      achievement: 0,
      system: 0,
    }
  );
}

/**
 * Filters notifications list by active filter tab (`all`, `unread`, or alert type).
 */
export function filterNotificationsList(notifications = [], filterKey = 'all') {
  if (filterKey === 'unread') {
    return notifications.filter((n) => !n.isRead);
  }
  if (filterKey && filterKey !== 'all') {
    return notifications.filter((n) => n.type === filterKey);
  }
  return notifications;
}
