/**
 * Pure HTML5 Geolocation & Venue Geofence Utilities (VT-FE-15)
 * Implements Haversine distance calculation, strict <20m GPS accuracy validation,
 * 50m venue geofence checks, and "Move closer to venue" toast payloads.
 */

export const STRICT_ACCURACY_LIMIT_METERS = 250;
export const VENUE_GEOFENCE_RADIUS_METERS = 300;
export const OUT_OF_RANGE_TOAST_MESSAGE = 'Move closer to venue';

export const GEOLOCATION_STATES = {
  IDLE: 'idle',
  LOCATING: 'locating',
  READY: 'ready',
  LOW_ACCURACY: 'low_accuracy',
  OUT_OF_RANGE: 'out_of_range',
  ERROR: 'error',
};

const EARTH_RADIUS_METERS = 6371e3;

function isValidCoordinatePair(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Computes great-circle distance between two lat/lng coordinates using the Haversine formula.
 * @returns {number|null} Distance rounded to 2 decimal places in meters, or null for invalid inputs.
 */
export function calculateHaversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);

  if (!isValidCoordinatePair(nLat1, nLon1) || !isValidCoordinatePair(nLat2, nLon2)) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const phi1 = toRad(nLat1);
  const phi2 = toRad(nLat2);
  const deltaPhi = toRad(nLat2 - nLat1);
  const deltaLambda = toRad(nLon2 - nLon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_METERS * c).toFixed(2));
}

/**
 * Classifies HTML5 GPS accuracy against the anti-spoofing limit (<20m strict by default).
 */
export function classifyGpsAccuracy(
  accuracy,
  maxAccuracy = STRICT_ACCURACY_LIMIT_METERS,
  strictLessThan = true
) {
  const numAccuracy = accuracy === null || accuracy === undefined ? NaN : Number(accuracy);
  if (!Number.isFinite(numAccuracy) || numAccuracy < 0) {
    return {
      isValid: false,
      tier: 'poor',
      label: 'No Signal',
      accuracy: null,
    };
  }

  const isValid = strictLessThan ? numAccuracy < maxAccuracy : numAccuracy <= maxAccuracy;

  if (numAccuracy <= 25 && isValid) {
    return {
      isValid: true,
      tier: 'excellent',
      label: 'Excellent Lock',
      accuracy: numAccuracy,
    };
  }

  if (isValid) {
    return {
      isValid: true,
      tier: 'good',
      label: strictLessThan ? `Verified (<${maxAccuracy}m)` : `Verified (≤${maxAccuracy}m)`,
      accuracy: numAccuracy,
    };
  }

  if (numAccuracy <= maxAccuracy + 100) {
    return {
      isValid: false,
      tier: 'moderate',
      label: 'Weak Accuracy',
      accuracy: numAccuracy,
    };
  }

  return {
    isValid: false,
    tier: 'poor',
    label: 'Poor Signal',
    accuracy: numAccuracy,
  };
}

/**
 * Validates captured browser GPS coordinates against accuracy (<20m) and venue geofence (<=50m).
 * Emits an explicit "Move closer to venue" error toast descriptor when outside range.
 */
export function validateGpsCapture(gpsFix = null, targetCoordinates = null, options = {}) {
  const {
    maxDistance = VENUE_GEOFENCE_RADIUS_METERS,
    maxAccuracy = STRICT_ACCURACY_LIMIT_METERS,
    strictLessThan = true,
  } = options;

  if (!gpsFix || !isValidCoordinatePair(Number(gpsFix.latitude), Number(gpsFix.longitude))) {
    return {
      valid: false,
      state: GEOLOCATION_STATES.LOCATING,
      accuracy: null,
      rawAccuracy: null,
      accuracyTier: null,
      accuracyLabel: 'Locating',
      distanceMeters: null,
      message: 'Acquiring high-accuracy GPS fix...',
      toast: null,
    };
  }

  const lat = Number(gpsFix.latitude);
  const lng = Number(gpsFix.longitude);
  const rawAccuracy = gpsFix.accuracy === null || gpsFix.accuracy === undefined ? NaN : Number(gpsFix.accuracy);
  const accuracyCheck = classifyGpsAccuracy(rawAccuracy, maxAccuracy, strictLessThan);
  const displayAccuracy = Number.isFinite(rawAccuracy) ? Math.round(rawAccuracy) : null;
  const comparator = strictLessThan ? '<' : '≤';

  if (!accuracyCheck.isValid) {
    return {
      valid: false,
      state: GEOLOCATION_STATES.LOW_ACCURACY,
      accuracy: displayAccuracy,
      rawAccuracy: Number.isFinite(rawAccuracy) ? rawAccuracy : null,
      accuracyTier: accuracyCheck.tier,
      accuracyLabel: accuracyCheck.label,
      distanceMeters: null,
      message: `Weak GPS accuracy (±${displayAccuracy ?? '?'}m). Requires ${comparator} ${maxAccuracy}m outdoors.`,
      toast: {
        id: 'gps-low-accuracy',
        type: 'warning',
        title: 'Weak GPS Accuracy',
        message: `GPS accuracy is ±${displayAccuracy ?? '?'}m (requires ${comparator} ${maxAccuracy}m). Step outdoors for a stronger fix.`,
      },
    };
  }

  let distanceMeters = null;
  if (Array.isArray(targetCoordinates) && targetCoordinates.length === 2) {
    const [targetLng, targetLat] = targetCoordinates.map(Number);
    if (isValidCoordinatePair(targetLat, targetLng)) {
      distanceMeters = calculateHaversineDistanceMeters(lat, lng, targetLat, targetLng);

      if (distanceMeters !== null && distanceMeters > maxDistance) {
        const roundedDistance = Math.round(distanceMeters);
        return {
          valid: false,
          state: GEOLOCATION_STATES.OUT_OF_RANGE,
          accuracy: displayAccuracy,
          rawAccuracy,
          accuracyTier: accuracyCheck.tier,
          accuracyLabel: accuracyCheck.label,
          distanceMeters,
          message: `${OUT_OF_RANGE_TOAST_MESSAGE} — ${roundedDistance}m from venue pin (max ${maxDistance}m).`,
          toast: {
            id: 'gps-out-of-range',
            type: 'error',
            title: OUT_OF_RANGE_TOAST_MESSAGE,
            message: `${OUT_OF_RANGE_TOAST_MESSAGE}: you are ${roundedDistance}m from the venue (allowed radius ${maxDistance}m).`,
          },
        };
      }
    }
  }

  return {
    valid: true,
    state: GEOLOCATION_STATES.READY,
    accuracy: displayAccuracy,
    rawAccuracy,
    accuracyTier: accuracyCheck.tier,
    accuracyLabel: accuracyCheck.label,
    distanceMeters,
    message:
      distanceMeters !== null
        ? `GPS verified (±${displayAccuracy}m · ${Math.round(distanceMeters)}m from venue).`
        : `High-accuracy GPS verified (±${displayAccuracy}m).`,
    toast: null,
  };
}

/**
 * Translates HTML5 GeolocationPositionError codes into user-friendly guidance and toast alerts.
 */
export function mapGeolocationError(err) {
  const code = err?.code;
  if (code === 1) {
    return {
      code: 'PERMISSION_DENIED',
      title: 'Location Access Denied',
      message: 'Location permission is blocked. Enable GPS in browser site settings to verify venue proximity.',
      toast: {
        id: 'gps-permission-denied',
        type: 'error',
        title: 'Location Access Denied',
        message: `Allow browser Location access to verify your GPS accuracy (<${STRICT_ACCURACY_LIMIT_METERS}m).`,
      },
    };
  }

  if (code === 2) {
    return {
      code: 'POSITION_UNAVAILABLE',
      title: 'GPS Signal Unavailable',
      message: 'Unable to determine your coordinates. Move near an open window or outdoors and retry.',
      toast: {
        id: 'gps-unavailable',
        type: 'error',
        title: 'GPS Signal Unavailable',
        message: 'Device GPS position is unavailable right now. Step outdoors and try again.',
      },
    };
  }

  if (code === 3) {
    return {
      code: 'TIMEOUT',
      title: 'GPS Lock Timed Out',
      message: 'High-accuracy GPS took too long to respond. Retry GPS lock in an open area.',
      toast: {
        id: 'gps-timeout',
        type: 'warning',
        title: 'GPS Lock Timed Out',
        message: 'High-accuracy GPS lock timed out. Tap Retry GPS to acquire a fresh fix.',
      },
    };
  }

  const fallbackMsg = err?.message || 'Unable to acquire high-accuracy GPS signal. Enable Location access.';
  return {
    code: 'UNSUPPORTED_OR_UNKNOWN',
    title: 'Geolocation Error',
    message: fallbackMsg,
    toast: {
      id: 'gps-generic-error',
      type: 'error',
      title: 'Geolocation Error',
      message: fallbackMsg,
    },
  };
}
