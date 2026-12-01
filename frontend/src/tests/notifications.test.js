import assert from 'node:assert/strict';
import {
  NOTIFICATION_TYPES,
  synthesizeStudentNotifications,
  normalizeSocketAlertNotification,
  resolveNotificationsState,
  computeNotificationStats,
  filterNotificationsList,
  formatNotificationRelativeTime,
} from '../utils/notifications.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}\n   -> ${err.message}`);
  }
}

console.log('\nVT-FE-22 In-App Notifications Center Tests\n');

test('synthesizeStudentNotifications creates cancellation, 24h reminder, RSVP, and badge alerts', () => {
  const now = new Date('2026-12-01T10:00:00.000Z').getTime();

  const rsvps = [
    {
      _id: 'rsvp-cancel',
      status: 'Accepted',
      updatedAt: '2026-12-01T09:00:00.000Z',
      eventId: {
        _id: 'evt-cancel',
        title: 'Flood Relief Camp',
        status: 'Cancelled',
        location: { city: 'Lahore' },
      },
    },
    {
      _id: 'rsvp-upcoming',
      status: 'Accepted',
      appliedAt: '2026-11-28T08:00:00.000Z',
      eventId: {
        _id: 'evt-soon',
        title: 'STEM Coding Camp',
        status: 'Published',
        startDate: new Date(now + 12 * 3600 * 1000).toISOString(),
        location: { city: 'Islamabad' },
      },
    },
  ];

  const profile = {
    badges: [{ name: 'Bronze', hoursThreshold: 50, awardedAt: '2026-11-30T10:00:00.000Z' }],
  };

  const alerts = synthesizeStudentNotifications({ rsvps, profile, nowMs: now });

  assert.ok(alerts.some((a) => a.type === NOTIFICATION_TYPES.CANCELLATION && a.title.includes('Flood Relief Camp')));
  assert.ok(alerts.some((a) => a.type === NOTIFICATION_TYPES.REMINDER && a.urgent === true && a.title.includes('STEM Coding Camp')));
  assert.ok(alerts.some((a) => a.type === NOTIFICATION_TYPES.APPLICATION && a.title.includes('Application Approved')));
  assert.ok(alerts.some((a) => a.type === NOTIFICATION_TYPES.ACHIEVEMENT && a.title.includes('Bronze')));
});

test('normalizeSocketAlertNotification parses backend event:cancelled and event:reminder Socket payloads', () => {
  const cancelAlert = normalizeSocketAlertNotification('event:cancelled', {
    eventId: 'evt-77',
    title: 'Weekend Beach Drive',
    message: 'Cancelled due to weather advisory.',
  });
  assert.equal(cancelAlert.type, NOTIFICATION_TYPES.CANCELLATION);
  assert.equal(cancelAlert.urgent, true);
  assert.ok(cancelAlert.title.includes('Weekend Beach Drive'));

  const remAlert = normalizeSocketAlertNotification('event:reminder', {
    eventId: 'evt-88',
    title: 'Hospital Buddy Shift',
    message: 'Starts in 24 hours.',
  });
  assert.equal(remAlert.type, NOTIFICATION_TYPES.REMINDER);
  assert.equal(remAlert.actionPath, '/student/scan/evt-88');

  assert.equal(normalizeSocketAlertNotification('unrelated:event', {}), null);
});

test('resolveNotificationsState tracks read/unread, removes dismissed items, and sorts unread first', () => {
  const raw = [
    { id: 'n-old-unread', type: NOTIFICATION_TYPES.APPLICATION, createdAt: '2026-11-30T10:00:00.000Z' },
    { id: 'n-new-read', type: NOTIFICATION_TYPES.REMINDER, createdAt: '2026-12-01T11:00:00.000Z' },
    { id: 'n-dismissed', type: NOTIFICATION_TYPES.CANCELLATION, createdAt: '2026-12-01T12:00:00.000Z' },
    { id: 'n-new-unread', type: NOTIFICATION_TYPES.CANCELLATION, createdAt: '2026-12-01T12:30:00.000Z' },
  ];

  const resolved = resolveNotificationsState(raw, ['n-new-read'], ['n-dismissed']);

  assert.equal(resolved.length, 3);
  assert.equal(resolved[0].id, 'n-new-unread');
  assert.equal(resolved[0].isRead, false);
  assert.equal(resolved[1].id, 'n-old-unread');
  assert.equal(resolved[1].isRead, false);
  assert.equal(resolved[2].id, 'n-new-read');
  assert.equal(resolved[2].isRead, true);
});

test('computeNotificationStats and filterNotificationsList summarize unread and alert types accurately', () => {
  const list = [
    { id: '1', type: NOTIFICATION_TYPES.CANCELLATION, isRead: false },
    { id: '2', type: NOTIFICATION_TYPES.REMINDER, isRead: false },
    { id: '3', type: NOTIFICATION_TYPES.APPLICATION, isRead: true },
    { id: '4', type: NOTIFICATION_TYPES.ACHIEVEMENT, isRead: true },
  ];

  const stats = computeNotificationStats(list);
  assert.deepEqual(stats, {
    total: 4,
    unread: 2,
    cancellation: 1,
    reminder: 1,
    application: 1,
    achievement: 1,
    system: 0,
  });

  assert.equal(filterNotificationsList(list, 'unread').length, 2);
  assert.equal(filterNotificationsList(list, NOTIFICATION_TYPES.CANCELLATION).length, 1);
  assert.equal(filterNotificationsList(list, NOTIFICATION_TYPES.REMINDER).length, 1);
  assert.equal(filterNotificationsList(list, 'all').length, 4);
});

test('formatNotificationRelativeTime prints compact elapsed intervals cleanly', () => {
  const base = new Date('2026-12-01T12:00:00.000Z').getTime();
  assert.equal(formatNotificationRelativeTime('2026-12-01T11:59:35.000Z', base), 'Just now');
  assert.equal(formatNotificationRelativeTime('2026-12-01T11:45:00.000Z', base), '15m ago');
  assert.equal(formatNotificationRelativeTime('2026-12-01T09:00:00.000Z', base), '3h ago');
  assert.equal(formatNotificationRelativeTime('2026-11-29T12:00:00.000Z', base), '2d ago');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
