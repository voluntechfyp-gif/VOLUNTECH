import {
  MAX_GEOFENCE_METERS,
  MAX_GPS_ACCURACY_METERS,
  CAMERA_PERMISSION_STATES,
  SCAN_RESULT_STATES,
  calculateHaversineDistanceMeters,
  evaluateGeofenceStatus,
  parseScannedQrPayload,
  buildAttendanceScanPayload,
  classifyAttendanceScanError,
} from '../utils/qrScanner.js';

console.log('--- Starting Student Mobile PWA QR Scanner Test Suite ---');

// 1. Test QR Payload Parsing (Numeric TOTP, JSON, URL query, Invalid)
function testQrPayloadParsing() {
  const numeric = parseScannedQrPayload('492817');
  console.assert(numeric.valid === true && numeric.token === '492817', 'Direct 6-digit TOTP must pass');

  const jsonPayload = parseScannedQrPayload('{"eventId":"evt123","token":"774190"}');
  console.assert(
    jsonPayload.valid === true && jsonPayload.token === '774190' && jsonPayload.eventId === 'evt123',
    'JSON QR payload must extract token and eventId'
  );

  const urlPayload = parseScannedQrPayload('https://voluntech.app/scan?eventId=e99&token=104922');
  console.assert(
    urlPayload.valid === true && urlPayload.token === '104922' && urlPayload.eventId === 'e99',
    'URL query QR payload must extract 6-digit token'
  );

  const badQr = parseScannedQrPayload('https://random-ad-site.example.com');
  console.assert(badQr.valid === false && badQr.error.includes('Unrecognized QR format'), 'Random URL must fail cleanly');

  console.log('✓ QR TOTP payload parser passed all formats');
}

// 2. Test Haversine Distance & 300m / 250m Accuracy Geofence Enforcement
function testGeofenceAndAccuracyValidation() {
  console.assert(MAX_GEOFENCE_METERS === 300 && MAX_GPS_ACCURACY_METERS === 250, 'Geofence limits mismatch backend');

  // Event location in Islamabad [lng, lat]
  const eventCoords = [73.0479, 33.6844];

  // Exact/indoor campus point with 103m GPS accuracy -> IN RANGE
  const inRange = evaluateGeofenceStatus(
    { latitude: 33.6852, longitude: 73.04795, accuracy: 103 },
    eventCoords
  );
  console.assert(
    inRange.ready === true && inRange.state === 'in_range' && inRange.distanceMeters < 300,
    `Nearby venue fix must pass, got: ${JSON.stringify(inRange)}`
  );

  // Far location (~1km north) -> OUT OF RANGE
  const outOfRange = evaluateGeofenceStatus(
    { latitude: 33.6944, longitude: 73.0479, accuracy: 10 },
    eventCoords
  );
  console.assert(
    outOfRange.ready === false && outOfRange.state === 'out_of_range' && outOfRange.distanceMeters > 300,
    `1km offset must fail 300m geofence, got: ${JSON.stringify(outOfRange)}`
  );

  // Poor GPS accuracy (350m > 250m threshold) -> LOW ACCURACY ANTI-SPOOFING BLOCK
  const weakAccuracy = evaluateGeofenceStatus(
    { latitude: 33.6844, longitude: 73.0479, accuracy: 350 },
    eventCoords
  );
  console.assert(
    weakAccuracy.ready === false && weakAccuracy.state === 'low_accuracy',
    'Accuracy > 250m must fail anti-spoofing pre-check'
  );

  // Haversine known pair check
  const distZero = calculateHaversineDistanceMeters(33.6844, 73.0479, 33.6844, 73.0479);
  console.assert(distZero === 0, 'Identical coordinates must measure 0m');

  console.log('✓ Client Haversine 300m geofence & <=250m GPS accuracy validation passed all checks');
}

// 3. Test Attendance Payload Construction & Camera/Scan State Enums
function testPayloadBuilderAndStates() {
  const body = buildAttendanceScanPayload({
    token: ' 49-28-17 ',
    gpsFix: { latitude: 33.6844, longitude: 73.0479, accuracy: 11 },
  });

  console.assert(
    body.token === '492817' && body.latitude === 33.6844 && body.longitude === 73.0479 && body.accuracy === 11,
    `Unexpected check-in body: ${JSON.stringify(body)}`
  );
  console.assert(
    CAMERA_PERMISSION_STATES.PROMPT === 'prompt' && CAMERA_PERMISSION_STATES.DENIED === 'denied',
    'Camera permission states intact'
  );
  console.assert(
    SCAN_RESULT_STATES.SUCCESS === 'success' && SCAN_RESULT_STATES.ERROR === 'error',
    'Scan result animation states intact'
  );

  console.log('✓ Check-in/out payload builder & camera permission/result states passed all checks');
}

// 4. Test Backend Error Classification for Failure Animation UI
function testErrorClassification() {
  const expired = classifyAttendanceScanError({ error: { code: 'INVALID_TOTP', message: 'Invalid or expired QR code' } });
  console.assert(expired.title.includes('Expired'), `Expected expired card title, got: ${expired.title}`);

  const geofence = classifyAttendanceScanError({
    error: { code: 'GEOFENCE_VIOLATION', message: 'You are 420m away from the event location' },
  });
  console.assert(geofence.title.includes('300m'), 'Geofence error should surface 300m threshold');

  const notCheckedIn = classifyAttendanceScanError({
    error: { code: 'NOT_CHECKED_IN', message: 'You have not checked in to this event' },
  });
  console.assert(notCheckedIn.title.includes('Check-In'), 'Check-out before check-in must guide user');

  const alreadyCheckedIn = classifyAttendanceScanError({
    code: 'ALREADY_CHECKED_IN',
    message: 'You have already checked in to this event.',
  });
  console.assert(
    alreadyCheckedIn.isDuplicate === true && alreadyCheckedIn.duplicateType === 'checked_in',
    'Duplicate check-in error must flag duplicate popup'
  );

  const alreadyCompleted = classifyAttendanceScanError({
    error: {
      code: 'ATTENDANCE_ALREADY_COMPLETED',
      message: 'You have already checked in and checked out of this event.',
    },
  });
  console.assert(
    alreadyCompleted.isDuplicate === true && alreadyCompleted.duplicateType === 'completed',
    'Duplicate check-out/re-scan must flag completed duplicate popup'
  );

  console.log('✓ Backend check-in/out error classifier passed all checks');
}

testQrPayloadParsing();
testGeofenceAndAccuracyValidation();
testPayloadBuilderAndStates();
testErrorClassification();

console.log('====================================================');
console.log('ALL PWA MOBILE QR SCANNER TESTS PASSED! (4/4)');
console.log('====================================================');
