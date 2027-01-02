import assert from 'node:assert/strict';
import {
  STRICT_ACCURACY_LIMIT_METERS,
  VENUE_GEOFENCE_RADIUS_METERS,
  OUT_OF_RANGE_TOAST_MESSAGE,
  GEOLOCATION_STATES,
  calculateHaversineDistanceMeters,
  classifyGpsAccuracy,
  validateGpsCapture,
  mapGeolocationError,
} from '../utils/geolocation.js';
import {
  calculateHaversineDistanceMeters as qrHaversine,
  classifyAttendanceScanError,
} from '../utils/qrScanner.js';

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

console.log('\nVT-FE-15 Browser GPS Capture & Accuracy Verification Tests\n');

test('Constants enforce 250m accuracy limit, 300m geofence, and required toast text', () => {
  assert.equal(STRICT_ACCURACY_LIMIT_METERS, 250);
  assert.equal(VENUE_GEOFENCE_RADIUS_METERS, 300);
  assert.equal(OUT_OF_RANGE_TOAST_MESSAGE, 'Move closer to venue');
});

test('classifyGpsAccuracy strictly accepts <250m and rejects >=250m', () => {
  const excellent = classifyGpsAccuracy(6);
  assert.equal(excellent.isValid, true);
  assert.equal(excellent.tier, 'excellent');

  const borderlineValid = classifyGpsAccuracy(249.9);
  assert.equal(borderlineValid.isValid, true);
  assert.equal(borderlineValid.tier, 'good');

  const exactLimitStrictFail = classifyGpsAccuracy(250);
  assert.equal(exactLimitStrictFail.isValid, false);
  assert.equal(exactLimitStrictFail.tier, 'moderate');

  const poor = classifyGpsAccuracy(420);
  assert.equal(poor.isValid, false);
  assert.equal(poor.tier, 'poor');

  const invalid = classifyGpsAccuracy(-5);
  assert.equal(invalid.isValid, false);

  const nonStrictBoundary = classifyGpsAccuracy(250, 250, false);
  assert.equal(nonStrictBoundary.isValid, true);
});

test('calculateHaversineDistanceMeters shares exact canonical math and guards bad coordinates', () => {
  assert.equal(calculateHaversineDistanceMeters, qrHaversine);
  assert.equal(calculateHaversineDistanceMeters(33.6844, 73.0479, 33.6844, 73.0479), 0);

  // ~33m northward offset from Islamabad venue
  const nearbyMeters = calculateHaversineDistanceMeters(33.6844, 73.0479, 33.6847, 73.0479);
  assert.ok(nearbyMeters > 25 && nearbyMeters <= 40, `Expected ~33m, got ${nearbyMeters}`);

  // Invalid coordinates safely return null
  assert.equal(calculateHaversineDistanceMeters(95, 73.0479, 33.6844, 73.0479), null);
  assert.equal(calculateHaversineDistanceMeters(33.6844, NaN, 33.6844, 73.0479), null);
});

test('validateGpsCapture handles locating state when fix is missing or malformed', () => {
  const missing = validateGpsCapture(null, [73.0479, 33.6844]);
  assert.equal(missing.valid, false);
  assert.equal(missing.state, GEOLOCATION_STATES.LOCATING);
  assert.equal(missing.toast, null);

  const malformed = validateGpsCapture({ latitude: 'bad', longitude: 73.0 }, [73.0479, 33.6844]);
  assert.equal(malformed.valid, false);
  assert.equal(malformed.state, GEOLOCATION_STATES.LOCATING);
});

test('validateGpsCapture blocks accuracy >= 250m and emits warning toast', () => {
  const atLimit = validateGpsCapture(
    { latitude: 33.6844, longitude: 73.0479, accuracy: 250 },
    [73.0479, 33.6844]
  );
  assert.equal(atLimit.valid, false);
  assert.equal(atLimit.state, GEOLOCATION_STATES.LOW_ACCURACY);
  assert.equal(atLimit.toast?.type, 'warning');
  assert.ok(atLimit.message.includes('< 250m'));

  const weakFix = validateGpsCapture(
    { latitude: 33.6844, longitude: 73.0479, accuracy: 310 },
    [73.0479, 33.6844]
  );
  assert.equal(weakFix.valid, false);
  assert.equal(weakFix.state, GEOLOCATION_STATES.LOW_ACCURACY);
  assert.equal(weakFix.accuracy, 310);
});

test('validateGpsCapture emits "Move closer to venue" error toast when distance > 300m', () => {
  // ~445m northward displacement from venue pin
  const outOfRange = validateGpsCapture(
    { latitude: 33.6884, longitude: 73.0479, accuracy: 103 },
    [73.0479, 33.6844]
  );
  assert.equal(outOfRange.valid, false);
  assert.equal(outOfRange.state, GEOLOCATION_STATES.OUT_OF_RANGE);
  assert.ok(outOfRange.distanceMeters > 300);
  assert.equal(outOfRange.toast?.type, 'error');
  assert.equal(outOfRange.toast?.title, 'Move closer to venue');
  assert.ok(outOfRange.toast?.message.includes('Move closer to venue'));
});

test('validateGpsCapture passes <250m GPS fix inside 300m venue radius and without target coords', () => {
  // ~103m indoor campus accuracy, ~111m from venue -> passes both <250m and <=300m
  const readyFix = validateGpsCapture(
    { latitude: 33.6854, longitude: 73.0479, accuracy: 103 },
    [73.0479, 33.6844]
  );
  assert.equal(readyFix.valid, true);
  assert.equal(readyFix.state, GEOLOCATION_STATES.READY);
  assert.equal(readyFix.toast, null);
  assert.ok(readyFix.distanceMeters <= 300);

  // Generic single-fix lookup without venue targetCoordinates (MapboxPinDrop use case)
  const genericFix = validateGpsCapture({ latitude: 33.6844, longitude: 73.0479, accuracy: 103 }, null);
  assert.equal(genericFix.valid, true);
  assert.equal(genericFix.state, GEOLOCATION_STATES.READY);
  assert.equal(genericFix.distanceMeters, null);
});

test('mapGeolocationError maps browser GeolocationPositionError codes cleanly', () => {
  const denied = mapGeolocationError({ code: 1 });
  assert.equal(denied.code, 'PERMISSION_DENIED');
  assert.equal(denied.toast.type, 'error');

  const unavailable = mapGeolocationError({ code: 2 });
  assert.equal(unavailable.code, 'POSITION_UNAVAILABLE');
  assert.equal(unavailable.toast.type, 'error');

  const timedOut = mapGeolocationError({ code: 3 });
  assert.equal(timedOut.code, 'TIMEOUT');
  assert.equal(timedOut.toast.type, 'warning');
});

test('classifyAttendanceScanError surfaces "Move closer to venue" hint for GEOFENCE_VIOLATION', () => {
  const errInfo = classifyAttendanceScanError({
    code: 'GEOFENCE_VIOLATION',
    message: 'Student is 92m away from the event venue.',
  });
  assert.ok(errInfo.title.includes('300m'));
  assert.ok(errInfo.hint.includes('Move closer to venue'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
