/**
 * Pure Utilities for NGO Manual Attendance Override Modal (VT-FE-16)
 * Handles attendee lookup by name/email/code, status normalization,
 * audit-reason validation matching VT-BE-17, and live metric delta math.
 */

export const OVERRIDE_ACTIONS = {
  CHECK_IN: 'check-in',
  COMPLETE: 'complete',
  CHECK_OUT: 'check-out',
};

export const ATTENDEE_STATUSES = {
  PENDING: 'PENDING',
  PRESENT: 'PRESENT',
  COMPLETED: 'COMPLETED',
};

export const PRESET_OVERRIDE_REASONS = [
  'Student phone battery died at check-in station',
  'GPS signal drift indoors (>20m accuracy limit)',
  'Camera permission or hardware failure on device',
  'Verified in-person by NGO Coordinator at desk',
];

/**
 * Extracts up to 2 uppercase initials from an attendee display name.
 */
export function formatAttendeeInitials(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return 'V';
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/**
 * Normalizes an RSVP / applicant or demo roster item into a uniform attendee record
 * preserving email, studentId, volunteer code, and attendance state.
 */
export function normalizeAttendeeRecord(item = {}, index = 0) {
  const populatedStudent =
    item.studentId && typeof item.studentId === 'object' ? item.studentId : null;

  const studentId = String(
    populatedStudent?._id || item.studentId || item._id || `stu-${index + 1}`
  );
  const rawName = populatedStudent?.name || item.name || 'Approved Volunteer';
  const rawEmail = populatedStudent?.email || item.email || '';
  const fallbackSuffix = studentId.slice(-3).toUpperCase() || String(index + 101);
  const code = item.code || `VOL-${fallbackSuffix}`;

  const rawStatus = String(item.status || ATTENDEE_STATUSES.PENDING).toUpperCase();
  let status = ATTENDEE_STATUSES.PENDING;
  if (rawStatus === ATTENDEE_STATUSES.PRESENT || rawStatus === 'CHECKEDIN') {
    status = ATTENDEE_STATUSES.PRESENT;
  } else if (
    rawStatus === ATTENDEE_STATUSES.COMPLETED ||
    rawStatus === 'CHECKEDOUT'
  ) {
    status = ATTENDEE_STATUSES.COMPLETED;
  }

  return {
    _id: studentId,
    studentId,
    rsvpId: item.rsvpId || (populatedStudent ? item._id : null),
    name: String(rawName).trim(),
    email: String(rawEmail).trim().toLowerCase(),
    code: String(code).trim(),
    status,
    method: item.method || null,
    verifiedHours:
      Number.isFinite(Number(item.verifiedHours)) && Number(item.verifiedHours) > 0
        ? Number(item.verifiedHours)
        : null,
  };
}

const STATUS_PRIORITY = {
  [ATTENDEE_STATUSES.PENDING]: 0,
  [ATTENDEE_STATUSES.PRESENT]: 1,
  [ATTENDEE_STATUSES.COMPLETED]: 2,
};

/**
 * Filters accepted event attendees by name, email, volunteer code, or studentId,
 * plus optional attendance status filter, sorting pending check-ins first.
 */
export function filterAttendeesByQuery(
  attendees = [],
  query = '',
  statusFilter = 'ALL'
) {
  const cleanQuery = String(query || '').trim().toLowerCase();
  const cleanStatus = String(statusFilter || 'ALL').toUpperCase();

  return attendees
    .filter((attendee) => {
      if (cleanStatus !== 'ALL' && attendee.status !== cleanStatus) {
        return false;
      }
      if (!cleanQuery) return true;

      const nameMatch = String(attendee.name || '').toLowerCase().includes(cleanQuery);
      const emailMatch = String(attendee.email || '').toLowerCase().includes(cleanQuery);
      const codeMatch = String(attendee.code || '').toLowerCase().includes(cleanQuery);
      const idMatch = String(attendee.studentId || attendee._id || '')
        .toLowerCase()
        .includes(cleanQuery);

      return nameMatch || emailMatch || codeMatch || idMatch;
    })
    .slice()
    .sort((a, b) => {
      const priorityDiff =
        (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9);
      if (priorityDiff !== 0) return priorityDiff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
}

/**
 * Computes summary counts per status across the attendee roster.
 */
export function computeRosterCounts(attendees = []) {
  return attendees.reduce(
    (acc, item) => {
      acc.all += 1;
      if (item.status === ATTENDEE_STATUSES.PRESENT) acc.present += 1;
      else if (item.status === ATTENDEE_STATUSES.COMPLETED) acc.completed += 1;
      else acc.pending += 1;
      return acc;
    },
    { all: 0, pending: 0, present: 0, completed: 0 }
  );
}

/**
 * Validates manual attendance override form inputs and builds the exact API request payload
 * required by backend POST /api/v1/attendance/manual-override/:eventId.
 */
export function validateManualOverrideForm({
  studentId,
  action = OVERRIDE_ACTIONS.CHECK_IN,
  reason = '',
  verifiedHours,
  defaultHours = 1,
} = {}) {
  const errors = {};

  if (!studentId || !String(studentId).trim()) {
    errors.studentId = 'Select an accepted volunteer from the lookup list.';
  }

  const allowedActions = Object.values(OVERRIDE_ACTIONS);
  const resolvedAction = allowedActions.includes(action)
    ? action
    : OVERRIDE_ACTIONS.CHECK_IN;

  const trimmedReason = String(reason || '').trim();
  if (!trimmedReason) {
    errors.reason = 'An audit reason is required for manual attendance overrides.';
  } else if (trimmedReason.length < 5) {
    errors.reason = 'Please enter at least 5 characters explaining the manual override.';
  } else if (trimmedReason.length > 300) {
    errors.reason = 'Override reason must not exceed 300 characters.';
  }

  let numericHours;
  if (
    resolvedAction === OVERRIDE_ACTIONS.COMPLETE ||
    resolvedAction === OVERRIDE_ACTIONS.CHECK_OUT
  ) {
    const rawHours =
      verifiedHours === '' || verifiedHours === undefined || verifiedHours === null
        ? defaultHours
        : verifiedHours;
    numericHours = Number(rawHours);
    if (!Number.isFinite(numericHours) || numericHours < 0 || numericHours > 24) {
      errors.verifiedHours = 'Verified hours must be between 0 and 24.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, payload: null };
  }

  const payload = {
    studentId: String(studentId).trim(),
    action: resolvedAction,
    reason: trimmedReason,
  };

  if (numericHours !== undefined) {
    payload.verifiedHours = Number(numericHours.toFixed(2));
  }

  return { valid: true, errors: {}, payload };
}

/**
 * Applies accurate live attendance KPI transitions when an override succeeds
 * without double-counting already checked-in attendees.
 */
export function applyManualOverrideMetricsDelta(
  prevStats = {},
  previousStatus = ATTENDEE_STATUSES.PENDING,
  action = OVERRIDE_ACTIONS.CHECK_IN,
  wasAlreadyManual = false
) {
  const base = {
    totalCheckedIn: Math.max(0, Number(prevStats.totalCheckedIn) || 0),
    currentlyPresent: Math.max(0, Number(prevStats.currentlyPresent) || 0),
    checkedOut: Math.max(0, Number(prevStats.checkedOut) || 0),
    manualOverrides: Math.max(0, Number(prevStats.manualOverrides) || 0),
  };

  const manualIncrement = wasAlreadyManual ? 0 : 1;

  if (action === OVERRIDE_ACTIONS.CHECK_IN) {
    if (previousStatus === ATTENDEE_STATUSES.PRESENT) {
      return base;
    }
    if (previousStatus === ATTENDEE_STATUSES.COMPLETED) {
      return {
        ...base,
        currentlyPresent: base.currentlyPresent + 1,
        checkedOut: Math.max(0, base.checkedOut - 1),
        manualOverrides: base.manualOverrides + manualIncrement,
      };
    }
    return {
      ...base,
      totalCheckedIn: base.totalCheckedIn + 1,
      currentlyPresent: base.currentlyPresent + 1,
      manualOverrides: base.manualOverrides + manualIncrement,
    };
  }

  // action === 'complete' | 'check-out'
  if (previousStatus === ATTENDEE_STATUSES.COMPLETED) {
    return {
      ...base,
      manualOverrides: base.manualOverrides + manualIncrement,
    };
  }

  if (previousStatus === ATTENDEE_STATUSES.PRESENT) {
    return {
      ...base,
      currentlyPresent: Math.max(0, base.currentlyPresent - 1),
      checkedOut: base.checkedOut + 1,
      manualOverrides: base.manualOverrides + manualIncrement,
    };
  }

  // PENDING directly marked complete
  return {
    ...base,
    totalCheckedIn: base.totalCheckedIn + 1,
    checkedOut: base.checkedOut + 1,
    manualOverrides: base.manualOverrides + manualIncrement,
  };
}
