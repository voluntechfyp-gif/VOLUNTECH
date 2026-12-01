/**
 * Pure utility functions for Live QR Presentation Dashboard (VT-FE-12).
 * Handles 30-second TOTP countdown synchronization, SVG countdown ring geometry,
 * live attendance metrics, and Socket.io feed updates.
 */

export const TOTP_PERIOD_SECONDS = 30;

/**
 * Matches backend speakeasy 30-second window calculation:
 * backend/src/controllers/attendanceController.js -> 30 - (Math.floor(Date.now() / 1000) % 30)
 */
export function computeTotpRemainingSeconds(nowMs = Date.now(), period = TOTP_PERIOD_SECONDS) {
  const epochSec = Math.floor(nowMs / 1000);
  const remaining = period - (epochSec % period);
  return remaining === 0 ? period : remaining;
}

/**
 * Returns current 30-second time step index
 */
export function getTotpStepIndex(nowMs = Date.now(), period = TOTP_PERIOD_SECONDS) {
  return Math.floor(Math.floor(nowMs / 1000) / period);
}

/**
 * Computes SVG strokeDasharray and strokeDashoffset for circular countdown ring.
 * Progress smoothly decreases from full ring (secondsLeft === 30) to empty (0).
 */
export function computeCountdownRingGeometry(
  secondsLeft,
  totalSeconds = TOTP_PERIOD_SECONDS,
  radius = 20
) {
  const clamped = Math.max(0, Math.min(totalSeconds, Number(secondsLeft) || 0));
  const circumference = Number((2 * Math.PI * radius).toFixed(2));
  const fraction = totalSeconds > 0 ? clamped / totalSeconds : 0;
  const strokeDashoffset = Number((circumference * (1 - fraction)).toFixed(2));

  return {
    radius,
    circumference,
    strokeDasharray: circumference,
    strokeDashoffset,
    progressPercent: Math.round(fraction * 100),
  };
}

/**
 * Formats 6-digit numeric TOTP code cleanly for readability (e.g. "492 817")
 */
export function formatTotpCodeDisplay(token = '') {
  const clean = String(token || '').trim();
  if (clean.length === 6) {
    return `${clean.slice(0, 3)} ${clean.slice(3)}`;
  }
  return clean || '------';
}

/**
 * Generates deterministic 6-digit fallback TOTP code per 30s time step when running in
 * unauthenticated / offline demo mode so countdown rotation visibly refreshes the QR payload.
 */
export function generateDemoTotpToken(eventId = 'demo-evt-10', nowMs = Date.now()) {
  const step = getTotpStepIndex(nowMs, TOTP_PERIOD_SECONDS);
  const seedStr = `${eventId}:${step}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash);
  return String(positive % 1000000).padStart(6, '0');
}

/**
 * Aggregates KPI metrics for the Live Feed sidebar matching UI/Html -> Body.png
 */
export function computeLiveAttendanceMetrics({
  totalCheckedIn = 0,
  currentlyPresent = 0,
  checkedOut = 0,
  registeredCount = 50,
} = {}) {
  const totalRegistered = Math.max(1, Number(registeredCount) || 50);
  const checkedInCount = Math.max(0, Number(totalCheckedIn) || 0);
  const presentNow = Math.max(0, Number(currentlyPresent) || 0);
  const checkedOutCount = Math.max(0, Number(checkedOut) || 0);
  const pendingCount = Math.max(0, totalRegistered - checkedInCount);
  const attendanceRate = Math.min(
    100,
    Math.round((checkedInCount / totalRegistered) * 100)
  );
  const progressPercent = Math.min(
    100,
    Math.round(((presentNow + checkedOutCount) / totalRegistered) * 100)
  );

  return {
    totalRegistered,
    checkedInCount,
    presentNow,
    checkedOutCount,
    pendingCount,
    attendanceRate,
    progressPercent,
  };
}

/**
 * Prepends live Socket.io attendance:update or override events cleanly to Recent Activity
 */
export function mergeLiveActivityEvent(existingFeed = [], updatePayload = {}) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const actionRaw = String(updatePayload.action || 'check-in').toLowerCase();
  const type = actionRaw.includes('out') || actionRaw.includes('complete') ? 'out' : 'in';

  const name =
    updatePayload.studentName ||
    (updatePayload.studentId
      ? `Volunteer #${String(updatePayload.studentId).slice(-4).toUpperCase()}`
      : 'Verified Student');

  const entry = {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    initials: name
      .split(' ')
      .slice(0, 2)
      .map((s) => s.charAt(0).toUpperCase())
      .join(''),
    type,
    label: type === 'out' ? 'Out' : 'In',
    time: timeStr,
    method: actionRaw.includes('manual') ? 'manual' : 'qr',
  };

  return [entry, ...existingFeed].slice(0, 25);
}

// Seeded fallback datasets for demo/offline projector preview
export const DEMO_QR_RECENT_ACTIVITY = [
  {
    id: 'act-1',
    name: 'Ahmed Hassan',
    initials: 'AH',
    type: 'in',
    label: 'In',
    time: '09:02 AM',
    method: 'qr',
  },
  {
    id: 'act-2',
    name: 'Fatima Ali',
    initials: 'FA',
    type: 'in',
    label: 'In',
    time: '08:58 AM',
    method: 'qr',
  },
  {
    id: 'act-3',
    name: 'Sarah Jenkins',
    initials: 'SJ',
    type: 'out',
    label: 'Out',
    time: '08:30 AM',
    method: 'qr',
  },
];

export const DEMO_ROSTER_OVERRIDES = [
  {
    _id: 'stu-1',
    name: 'Michael Chen',
    email: 'michael.chen@nust.edu.pk',
    code: 'VOL-892',
    status: 'PENDING',
  },
  {
    _id: 'stu-2',
    name: 'Emma Davis',
    email: 'emma.davis@lums.edu.pk',
    code: 'VOL-441',
    status: 'PRESENT',
  },
  {
    _id: 'stu-3',
    name: 'Bilal Raza',
    email: 'bilal.raza@uaf.edu.pk',
    code: 'VOL-319',
    status: 'PENDING',
  },
  {
    _id: 'stu-4',
    name: 'Ayesha Khan',
    email: 'ayesha.khan@comsats.edu.pk',
    code: 'VOL-514',
    status: 'PENDING',
  },
  {
    _id: 'stu-5',
    name: 'Zainab Tariq',
    email: 'zainab.tariq@fast.edu.pk',
    code: 'VOL-628',
    status: 'COMPLETED',
    verifiedHours: 4,
  },
];
