const AppError = require('./AppError');

/**
 * Calculates great-circle distance between two GPS coordinates using Haversine formula.
 *
 * @param {number} lat1 - Latitude of point 1 in decimal degrees
 * @param {number} lon1 - Longitude of point 1 in decimal degrees
 * @param {number} lat2 - Latitude of point 2 in decimal degrees
 * @param {number} lon2 - Longitude of point 2 in decimal degrees
 * @returns {number} Distance in meters
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const toRad = (degrees) => (degrees * Math.PI) / 180;

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Validates GPS location against event coordinates with anti-spoofing accuracy check.
 * Rejects if GPS accuracy > 250m or distance > 300m.
 *
 * @param {Object} params
 * @param {number} params.userLat - User latitude
 * @param {number} params.userLng - User longitude
 * @param {number} params.accuracy - User GPS accuracy in meters
 * @param {number[]} params.eventCoordinates - GeoJSON coordinates [longitude, latitude]
 * @param {number} [params.maxDistance=300] - Maximum allowable distance in meters (default 300m)
 * @param {number} [params.maxAccuracy=250] - Maximum allowable GPS accuracy in meters (default 250m)
 * @returns {{ distance: number, accuracy: number }} Validated location details
 */
function verifyGeofence({
  userLat,
  userLng,
  accuracy,
  eventCoordinates,
  maxDistance = 300,
  maxAccuracy = 250,
}) {
  if (userLat === undefined || userLng === undefined) {
    throw new AppError(
      'GPS coordinates (latitude, longitude) are required for attendance verification.',
      400,
      'LOCATION_REQUIRED'
    );
  }

  const numLat = parseFloat(userLat);
  const numLng = parseFloat(userLng);
  const numAcc = parseFloat(accuracy);

  if (isNaN(numLat) || isNaN(numLng)) {
    throw new AppError(
      'Invalid GPS coordinates provided.',
      400,
      'INVALID_COORDINATES'
    );
  }

  // Anti-spoofing / accuracy check: accuracy must not exceed maxAccuracy (20m)
  if (isNaN(numAcc) || numAcc < 0 || numAcc > maxAccuracy) {
    throw new AppError(
      `GPS accuracy too low (${numAcc || 'unknown'}m). Anti-spoofing enforcement requires accuracy ≤ ${maxAccuracy}m.`,
      403,
      'GPS_ACCURACY_TOO_LOW'
    );
  }

  // eventCoordinates format in GeoJSON: [longitude, latitude]
  const [eventLng, eventLat] = eventCoordinates;

  const distanceMeters = calculateDistance(numLat, numLng, eventLat, eventLng);

  // Round distance to 2 decimal places
  const roundedDistance = parseFloat(distanceMeters.toFixed(2));

  // Geofence check: distance must not exceed maxDistance (50m)
  if (roundedDistance > maxDistance) {
    throw new AppError(
      `Location verification failed: You are ${roundedDistance}m away from the event location. Maximum allowed distance is ${maxDistance}m.`,
      403,
      'GEOFENCE_VIOLATION'
    );
  }

  return {
    distance: roundedDistance,
    accuracy: numAcc,
    latitude: numLat,
    longitude: numLng,
  };
}

module.exports = {
  calculateDistance,
  verifyGeofence,
};
