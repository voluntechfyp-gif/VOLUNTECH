/**
 * Pure real-time Socket.io reducer, latency SLA checker, and feed formatter
 * for Live Attendee Counter & NGO Dashboard integration (VT-FE-14).
 */

export const SOCKET_LATENCY_SLA_MS = 1500;

export const SOCKET_CONNECTION_STATES = {
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
};

/**
 * Measures update latency and confirms adherence to the <= 1.5s SLA
 */
export function measureSocketUpdateLatencyMs(emittedAtMs, receivedAtMs = Date.now()) {
  if (!Number.isFinite(emittedAtMs) || !Number.isFinite(receivedAtMs)) {
    return { latencyMs: 0, withinSla: true };
  }
  const latencyMs = Math.max(0, Math.round(receivedAtMs - emittedAtMs));
  return {
    latencyMs,
    withinSla: latencyMs <= SOCKET_LATENCY_SLA_MS,
  };
}

/**
 * Reductively updates live NGO dashboard and per-event attendance counters
 * immediately upon receiving a backend Socket.io `attendance:update` payload:
 * { eventId, liveCount, action: 'check-in'|'check-out'|'manual-override-*', studentId, verifiedHours }
 */
export function reduceLiveAttendanceDelta(currentState = {}, payload = {}) {
  const {
    attendedTotal = 0,
    presentNow = 0,
    checkedOutTotal = 0,
    hoursDelivered = 0,
    perEventCounts = {},
  } = currentState;

  const eventId = payload.eventId ? String(payload.eventId) : null;
  const action = String(payload.action || 'check-in').toLowerCase();
  const prevEventInfo = (eventId && perEventCounts[eventId]) || {
    presentCount: 0,
    checkedOutCount: 0,
    totalAttended: 0,
  };

  let nextAttendedTotal = Number(attendedTotal) || 0;
  let nextPresentNow = Number(presentNow) || 0;
  let nextCheckedOutTotal = Number(checkedOutTotal) || 0;
  let nextHoursDelivered = Number(hoursDelivered) || 0;

  let nextEventPresent = prevEventInfo.presentCount;
  let nextEventCheckedOut = prevEventInfo.checkedOutCount;
  let nextEventTotal = prevEventInfo.totalAttended;

  const isCheckOut = action.includes('check-out') || action.includes('complete');
  const isCheckIn = action.includes('check-in') && !isCheckOut;

  if (isCheckIn) {
    nextAttendedTotal += 1;
    nextEventTotal =
      typeof payload.liveCount === 'number'
        ? Math.max(payload.liveCount, prevEventInfo.totalAttended)
        : prevEventInfo.totalAttended + 1;
    nextEventPresent = prevEventInfo.presentCount + 1;
    nextPresentNow += 1;
  } else if (isCheckOut) {
    nextEventPresent =
      typeof payload.liveCount === 'number'
        ? Math.max(0, payload.liveCount)
        : Math.max(0, prevEventInfo.presentCount - 1);
    const deltaPresent = nextEventPresent - prevEventInfo.presentCount;
    nextPresentNow = Math.max(0, nextPresentNow + deltaPresent);
    nextCheckedOutTotal += 1;
    nextEventCheckedOut += 1;

    if (Number.isFinite(Number(payload.verifiedHours)) && Number(payload.verifiedHours) > 0) {
      nextHoursDelivered = Number((nextHoursDelivered + Number(payload.verifiedHours)).toFixed(2));
    }
  }

  return {
    attendedTotal: nextAttendedTotal,
    presentNow: nextPresentNow,
    checkedOutTotal: nextCheckedOutTotal,
    hoursDelivered: nextHoursDelivered,
    perEventCounts: eventId
      ? {
          ...perEventCounts,
          [eventId]: {
            presentCount: nextEventPresent,
            checkedOutCount: nextEventCheckedOut,
            totalAttended: nextEventTotal,
          },
        }
      : perEventCounts,
  };
}

/**
 * Formats incoming Socket.io `attendance:update` into NGO Dashboard Recent Activity item
 */
export function formatLiveDashboardActivity(payload = {}, eventTitleMap = {}) {
  const action = String(payload.action || 'check-in').toLowerCase();
  const eventName =
    eventTitleMap[payload.eventId] ||
    payload.eventTitle ||
    'Active Volunteering Event';

  const studentLabel =
    payload.studentName ||
    (payload.studentId
      ? `Volunteer #${String(payload.studentId).slice(-4).toUpperCase()}`
      : 'Verified Volunteer');

  let title = 'Live Check-In Verified';
  let detail = `${studentLabel} checked in to "${eventName}".`;
  let category = 'check-in';

  if (action.includes('complete')) {
    title = 'Attendance Completed (Manual)';
    detail = `${studentLabel} logged ${payload.verifiedHours || 0}h for "${eventName}".`;
    category = 'manual';
  } else if (action.includes('check-out')) {
    title = 'Live Check-Out Verified';
    detail = `${studentLabel} checked out (${payload.verifiedHours || 0}h) from "${eventName}".`;
    category = 'check-out';
  } else if (action.includes('manual')) {
    title = 'Manual Override Recorded';
    detail = `${studentLabel} marked present for "${eventName}".`;
    category = 'manual';
  }

  return {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    detail,
    category,
    timeLabel: 'Just now',
    eventId: payload.eventId || null,
  };
}

/**
 * Deduplicates incoming list of event IDs while preserving strings
 */
export function normalizeEventRoomIds(eventsOrIds = []) {
  const ids = (eventsOrIds || [])
    .map((item) => (typeof item === 'object' && item !== null ? item._id || item.id : item))
    .filter((id) => Boolean(id) && !String(id).startsWith('demo-'))
    .map((id) => String(id));

  return Array.from(new Set(ids));
}
