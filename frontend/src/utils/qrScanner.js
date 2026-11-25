/**
 * Pure utilities for Student Mobile Camera QR Scanner PWA (VT-FE-13).
 * Implements QR TOTP payload extraction, client-side Haversine geofence pre-check,
 * GPS accuracy anti-spoofing feedback, and backend error classification.
 */

export const MAX_GEOFENCE_METERS = 50;
export const MAX_GPS_ACCURACY_METERS = 20;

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
 * Great-circle Haversine distance in meters between two lat/lng points
 * Matches backend/src/utils/haversine.js
 */
export function calculateHaversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (deg) => (deg * Math.PI) / 180;

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Evaluates current GPS fix against event coordinates (50m geofence, <=20m accuracy)
 */
export function evaluateGeofenceStatus(
  gpsFix = null,
  eventCoordinates = null,
  maxDistance = MAX_GEOFENCE_METERS,
  maxAccuracy = MAX_GPS_ACCURACY_METERS
) {
  if (!gpsFix || !Number.isFinite(gpsFix.latitude) || !Number.isFinite(gpsFix.longitude)) {
    return {
      ready: false,
      state: 'locating',
      distanceMeters: null,
      accuracy: null,
      message: 'Acquiring high-accuracy GPS fix...',
    };
  }

  const accuracy = Number.isFinite(gpsFix.accuracy) ? Math.round(gpsFix.accuracy) : null;
  if (accuracy === null || accuracy < 0 || accuracy > maxAccuracy) {
    return {
      ready: false,
      state: 'low_accuracy',
      distanceMeters: null,
      accuracy,
      message: `Weak GPS accuracy (±${accuracy ?? '?'}m). Requires ≤ ${maxAccuracy}m outdoors.`,
    };
  }

  if (Array.isArray(eventCoordinates) && eventCoordinates.length === 2) {
    const [eventLng, eventLat] = eventCoordinates.map(Number);
    if (Number.isFinite(eventLat) && Number.isFinite(eventLng)) {
      const distanceMeters = calculateHaversineDistanceMeters(
        gpsFix.latitude,
        gpsFix.longitude,
        eventLat,
        eventLng
      );

      if (distanceMeters > maxDistance) {
        return {
          ready: false,
          state: 'out_of_range',
          distanceMeters,
          accuracy,
          message: `You are ${Math.round(distanceMeters)}m from venue pin (max ${maxDistance}m).`,
        };
      }

      return {
        ready: true,
        state: 'in_range',
        distanceMeters,
        accuracy,
        message: `GPS Locked • ${Math.round(distanceMeters)}m from venue (±${accuracy}m)`,
      };
    }
  }

  return {
    ready: true,
    state: 'gps_locked',
    distanceMeters: null,
    accuracy,
    message: `GPS Accuracy Strong (±${accuracy}m)`,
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
      title: 'Outside 50m Venue Geofence',
      detail: msg,
      hint: 'Walk closer to the NGO check-in station',
    };
  }

  if (code === 'GPS_ACCURACY_TOO_LOW' || msg.toLowerCase().includes('accuracy')) {
    return {
      title: 'GPS Signal Accuracy Too Low',
      detail: msg,
      hint: 'Step near an open window or outdoors for ≤20m GPS lock',
    };
  }

  if (code === 'RSVP_NOT_ACCEPTED') {
    return {
      title: 'RSVP Approval Required',
      detail: 'Only volunteers with an Accepted RSVP for this event can check in.',
      hint: 'Check your RSVP status under My Events',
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
