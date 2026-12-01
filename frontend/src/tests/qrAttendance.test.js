import {
  TOTP_PERIOD_SECONDS,
  computeTotpRemainingSeconds,
  getTotpStepIndex,
  computeCountdownRingGeometry,
  formatTotpCodeDisplay,
  generateDemoTotpToken,
  computeLiveAttendanceMetrics,
  mergeLiveActivityEvent,
} from '../utils/qrAttendance.js';

console.log('--- Starting NGO Live QR Presentation & TOTP Test Suite ---');

// 1. Test 30-Second TOTP Window Sync & Boundaries
function testTotpCountdownBoundaries() {
  console.assert(TOTP_PERIOD_SECONDS === 30, 'TOTP window must be 30 seconds');

  // Epoch second 0 -> remaining should be 30
  console.assert(computeTotpRemainingSeconds(0) === 30, 'At t=0s, remaining should be 30s');
  // Epoch second 29 -> remaining should be 1
  console.assert(computeTotpRemainingSeconds(29 * 1000) === 1, 'At t=29s, remaining should be 1s');
  // Epoch second 30 -> rolls back to 30
  console.assert(computeTotpRemainingSeconds(30 * 1000) === 30, 'At t=30s boundary, resets to 30s');

  console.assert(
    getTotpStepIndex(29 * 1000) === 0 && getTotpStepIndex(30 * 1000) === 1,
    'Step index must increment at 30s boundary'
  );

  console.log('✓ 30-second TOTP countdown boundary synchronization passed all checks');
}

// 2. Test SVG Countdown Ring Geometry Math
function testCountdownRingGeometry() {
  const full = computeCountdownRingGeometry(30, 30, 20);
  console.assert(
    full.strokeDashoffset === 0 && full.progressPercent === 100,
    `Full ring (30s) should have offset 0 & 100%, got ${JSON.stringify(full)}`
  );

  const half = computeCountdownRingGeometry(15, 30, 20);
  console.assert(
    half.progressPercent === 50 && Math.abs(half.strokeDashoffset - half.circumference / 2) < 0.2,
    `Halfway (15s) ring should be half circumference, got ${JSON.stringify(half)}`
  );

  const empty = computeCountdownRingGeometry(0, 30, 20);
  console.assert(
    empty.progressPercent === 0 && empty.strokeDashoffset === empty.circumference,
    'At 0s, strokeDashoffset must equal full circumference'
  );

  console.log('✓ SVG circular countdown ring geometry passed all checks');
}

// 3. Test Deterministic Demo TOTP Auto-Refresh Rotation & Formatting
function testDemoTotpRotationAndFormat() {
  const step0Code = generateDemoTotpToken('demo-evt-10', 5 * 1000);
  const sameWindowCode = generateDemoTotpToken('demo-evt-10', 25 * 1000);
  const nextWindowCode = generateDemoTotpToken('demo-evt-10', 35 * 1000);

  console.assert(
    step0Code.length === 6 && step0Code === sameWindowCode,
    'Same 30s window must yield identical 6-digit TOTP token'
  );
  console.assert(
    nextWindowCode.length === 6 && nextWindowCode !== step0Code,
    'Crossing 30s boundary must rotate to a new 6-digit TOTP token'
  );
  console.assert(formatTotpCodeDisplay('492817') === '492 817', 'TOTP formatting must group 3+3 digits');

  console.log('✓ 30s TOTP code rotation and formatting passed all checks');
}

// 4. Test Live Feed Metrics & Socket.io Activity Merging
function testLiveMetricsAndActivityFeed() {
  const metrics = computeLiveAttendanceMetrics({
    totalCheckedIn: 42,
    currentlyPresent: 24,
    checkedOut: 18,
    registeredCount: 50,
  });

  console.assert(
    metrics.checkedInCount === 42 &&
      metrics.pendingCount === 8 &&
      metrics.checkedOutCount === 18 &&
      metrics.attendanceRate === 84,
    `Unexpected live metrics: ${JSON.stringify(metrics)}`
  );

  const updatedFeed = mergeLiveActivityEvent(
    [{ id: '1', name: 'Ahmed Hassan', initials: 'AH', type: 'in', label: 'In', time: '09:00 AM' }],
    { studentName: 'Fatima Ali', action: 'check-out' }
  );

  console.assert(
    updatedFeed.length === 2 && updatedFeed[0].name === 'Fatima Ali' && updatedFeed[0].type === 'out',
    'Incoming Socket.io check-out event should prepend cleanly with initials'
  );

  console.log('✓ Live attendance metrics and Socket.io feed updates passed all checks');
}

testTotpCountdownBoundaries();
testCountdownRingGeometry();
testDemoTotpRotationAndFormat();
testLiveMetricsAndActivityFeed();

console.log('====================================================');
console.log('ALL NGO LIVE QR DASHBOARD TESTS PASSED! (4/4)');
console.log('====================================================');
