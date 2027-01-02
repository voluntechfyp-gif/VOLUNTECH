/**
 * Pure utilities for Student Mobile Camera QR Scanner PWA (VT-FE-13).
 * Implements QR TOTP payload extraction, client-side Haversine geofence pre-check,
 * GPS accuracy anti-spoofing feedback, and backend error classification.
 */

import {
  calculateHaversineDistanceMeters,
  validateGpsCapture,
  GEOLOCATION_STATES,
  OUT_OF_RANGE_TOAST_MESSAGE,
  STRICT_ACCURACY_LIMIT_METERS,
  VENUE_GEOFENCE_RADIUS_METERS,
} from './geolocation.js';

export const MAX_GEOFENCE_METERS = VENUE_GEOFENCE_RADIUS_METERS;
export const MAX_GPS_ACCURACY_METERS = STRICT_ACCURACY_LIMIT_METERS;
export { calculateHaversineDistanceMeters };

export const CAMERA_PERMISSION_STATES = {
  PROMPT: 'prompt',
  REQUESTING: 'requesting',
  ACTIVE: 'active',
  DENIED: 'denied',
  UNAVAILABLE: 'unavailable',
};

export const SCAN_RESULT_STATES = {
  IDLE: 'idle',
  PROCESSING: 'processing',
  SUCCESS: 'success',
  ERROR: 'error',
};

/**
 * Evaluates current GPS fix against event coordinates (50m geofence, <=20m accuracy)
 */
export function evaluateGeofenceStatus(
  gpsFix = null,
  eventCoordinates = null,
  maxDistance = MAX_GEOFENCE_METERS,
  maxAccuracy = MAX_GPS_ACCURACY_METERS
) {
  const result = validateGpsCapture(gpsFix, eventCoordinates, {
    maxDistance,
    maxAccuracy,
    strictLessThan: false,
  });

  if (result.state === GEOLOCATION_STATES.LOCATING) {
    return {
      ready: false,
      state: 'locating',
      distanceMeters: null,
      accuracy: null,
      message: result.message,
    };
  }

  if (result.state === GEOLOCATION_STATES.LOW_ACCURACY) {
    return {
      ready: false,
      state: 'low_accuracy',
      distanceMeters: null,
      accuracy: result.accuracy,
      message: result.message,
    };
  }

  if (result.state === GEOLOCATION_STATES.OUT_OF_RANGE) {
    return {
      ready: false,
      state: 'out_of_range',
      distanceMeters: result.distanceMeters,
      accuracy: result.accuracy,
      message: `${OUT_OF_RANGE_TOAST_MESSAGE} — you are ${Math.round(result.distanceMeters)}m from venue pin (max ${maxDistance}m).`,
    };
  }

  if (result.distanceMeters !== null) {
    return {
      ready: true,
      state: 'in_range',
      distanceMeters: result.distanceMeters,
      accuracy: result.accuracy,
      message: `GPS Locked • ${Math.round(result.distanceMeters)}m from venue (±${result.accuracy}m)`,
    };
  }

  return {
    ready: true,
    state: 'gps_locked',
    distanceMeters: null,
    accuracy: result.accuracy,
    message: `GPS Accuracy Strong (±${result.accuracy}m)`,
  };
}

/**
 * Parses scanned QR data into a verified 6-digit TOTP token.
 * Accepts direct 6-digit string ("492817"), JSON ("{\"token\":\"492817\",\"eventId\":\"...\"}"),
 * or URL/query containing ?token=492817.
 */
export function parseScannedQrPayload(rawText = '') {
  const clean = String(rawText || '').trim();
  if (!clean) {
    return { valid: false, token: null, eventId: null, error: 'Empty QR code scanned.' };
  }

  // Case 1: Pure 6-digit numeric TOTP string (default emitted by backend attendanceController)
  if (/^\d{6}$/.test(clean)) {
    return { valid: true, token: clean, eventId: null, error: null };
  }

  // Case 2: JSON payload
  if (clean.startsWith('{') && clean.endsWith('}')) {
    try {
      const parsed = JSON.parse(clean);
      const token = String(parsed.token || parsed.otp || '').replace(/\D/g, '');
      if (/^\d{6}$/.test(token)) {
        return {
          valid: true,
          token,
          eventId: parsed.eventId || null,
          error: null,
        };
      }
    } catch {
      // fall through
    }
  }

  // Case 3: URL / Query parameter containing token=XXXXXX
  const match = clean.match(/[?&]token=(\d{6})\b/i);
  if (match && match[1]) {
    const evtMatch = clean.match(/[?&]eventId=([a-zA-Z0-9_-]+)/i);
    return {
      valid: true,
      token: match[1],
      eventId: evtMatch?.[1] || null,
      error: null,
    };
  }

  return {
    valid: false,
    token: null,
    eventId: null,
    error: 'Unrecognized QR format. Please scan an official VolunTech attendance QR code.',
  };
}

/**
 * Builds backend POST /api/v1/attendance/check-in|check-out/:eventId payload
 */
export function buildAttendanceScanPayload({ token, gpsFix }) {
  return {
    token: String(token || '').replace(/\D/g, '').slice(0, 6),
    latitude: Number(gpsFix?.latitude),
    longitude: Number(gpsFix?.longitude),
    accuracy: Number(gpsFix?.accuracy),
  };
}

/**
 * Maps backend attendance error codes and messages to actionable failure UI cards
 */
export function classifyAttendanceScanError(err = {}) {
  const code = err?.error?.code || err?.code || '';
  const msg = err?.error?.message || err?.message || 'Verification failed. Please try again.';

  if (code === 'INVALID_TOTP' || msg.toLowerCase().includes('expired')) {
    return {
      title: 'QR Code Expired or Invalid',
      detail: 'TOTP attendance codes rotate every 30 seconds. Point your camera at the current code on the organizer screen.',
      hint: 'Scan the refreshed code',
    };
  }

  if (code === 'GEOFENCE_VIOLATION' || msg.toLowerCase().includes('away from the event')) {
    return {
      title: `Outside ${MAX_GEOFENCE_METERS}m Venue Geofence`,
      detail: msg,
      hint: `${OUT_OF_RANGE_TOAST_MESSAGE} and stay within ${MAX_GEOFENCE_METERS}m of check-in`,
    };
  }

  if (code === 'GPS_ACCURACY_TOO_LOW' || msg.toLowerCase().includes('accuracy')) {
    return {
      title: 'GPS Signal Accuracy Too Low',
      detail: msg,
      hint: `Step near an open window or outdoors for ≤${MAX_GPS_ACCURACY_METERS}m GPS lock`,
    };
  }

  if (code === 'RSVP_NOT_ACCEPTED') {
    return {
      title: 'RSVP Approval Required',
      detail: 'Only volunteers with an Accepted RSVP for this event can check in.',
      hint: 'Check your RSVP status under My Events',
    };
  }

  if (
    code === 'ATTENDANCE_ALREADY_COMPLETED' ||
    code === 'ALREADY_CHECKED_OUT' ||
    msg.toLowerCase().includes('already checked in and checked out') ||
    msg.toLowerCase().includes('already checked out')
  ) {
    return {
      isDuplicate: true,
      duplicateType: 'completed',
      title: 'Already Scanned — Attendance Complete',
      detail:
        'You have already checked in and checked out of this event. The same student cannot scan again.',
      hint: 'View your logged hours under My Events or Achievements',
    };
  }

  if (code === 'ALREADY_CHECKED_IN' || msg.toLowerCase().includes('already checked in')) {
    return {
      isDuplicate: true,
      duplicateType: 'checked_in',
      title: 'Already Checked In',
      detail:
        'You have already scanned Check-In for this event. The same student cannot check in twice.',
      hint: 'Switch to Check-Out mode when you finish volunteering',
    };
  }

  if (code === 'NOT_CHECKED_IN') {
    return {
      title: 'No Prior Check-In Found',
      detail: 'Please switch to Check-In mode and scan first before checking out.',
      hint: 'Switch to Check-In mode',
    };
  }

  return {
    title: 'Verification Failed',
    detail: msg,
    hint: 'Retry scan',
  };
}

export const DEMO_SCANNER_EVENTS = [
  {
    _id: 'demo-evt-10',
    title: 'Community Coding Bootcamp 2026',
    organizationName: 'TechForGood NGO',
    hoursAwarded: 6.0,
    location: {
      type: 'Point',
      coordinates: [73.0479, 33.6844],
      address: 'Tech Hub, Blue Area',
      city: 'Islamabad',
    },
  },
  {
    _id: 'demo-evt-09',
    title: 'Weekend Community Garden Restoration',
    organizationName: 'Edhi Foundation Pakistan',
    hoursAwarded: 4.0,
    location: {
      type: 'Point',
      coordinates: [72.9915, 33.6425],
      address: 'Trail 5 Parking Area, Margalla Hills',
      city: 'Islamabad',
    },
  },
];
