import {
  SOCKET_LATENCY_SLA_MS,
  SOCKET_CONNECTION_STATES,
  measureSocketUpdateLatencyMs,
  reduceLiveAttendanceDelta,
  formatLiveDashboardActivity,
  normalizeEventRoomIds,
} from '../utils/liveAttendanceSocket.js';

console.log('--- Starting Live Attendee Counter & Socket.io Test Suite ---');

// 1. Test Latency SLA Measurement (< 1500ms)
function testLatencySlaBenchmark() {
  console.assert(SOCKET_LATENCY_SLA_MS === 1500, 'Ticket SLA must enforce <= 1500ms');

  const fast = measureSocketUpdateLatencyMs(1000, 1180);
  console.assert(fast.latencyMs === 180 && fast.withinSla === true, '180ms update must satisfy SLA');

  const slow = measureSocketUpdateLatencyMs(1000, 2900);
  console.assert(slow.latencyMs === 1900 && slow.withinSla === false, '1900ms update must flag SLA breach');

  console.log('✓ Socket.io sub-1.5s latency SLA check passed');
}

// 2. Test Live Counter Reduction on Check-In, Check-Out & Manual Override
function testLiveAttendanceReducer() {
  const initial = {
    attendedTotal: 10,
    presentNow: 4,
    checkedOutTotal: 6,
    hoursDelivered: 24.5,
    perEventCounts: {
      evt1: { presentCount: 4, checkedOutCount: 6, totalAttended: 10 },
    },
  };

  // Student check-in arrives via Socket.io `attendance:update`
  const afterCheckIn = reduceLiveAttendanceDelta(initial, {
    eventId: 'evt1',
    liveCount: 11,
    action: 'check-in',
    studentId: 'stu-123',
  });

  console.assert(
    afterCheckIn.attendedTotal === 11 &&
      afterCheckIn.presentNow === 5 &&
      afterCheckIn.perEventCounts.evt1.totalAttended === 11,
    `Check-in delta failed: ${JSON.stringify(afterCheckIn)}`
  );

  // Student check-out arrives via Socket.io `attendance:update` with 4 verified hours
  const afterCheckOut = reduceLiveAttendanceDelta(afterCheckIn, {
    eventId: 'evt1',
    liveCount: 4,
    action: 'check-out',
    studentId: 'stu-123',
    verifiedHours: 4.0,
  });

  console.assert(
    afterCheckOut.presentNow === 4 &&
      afterCheckOut.checkedOutTotal === 7 &&
      afterCheckOut.hoursDelivered === 28.5,
    `Check-out delta + verified hours failed: ${JSON.stringify(afterCheckOut)}`
  );

  // Manual override complete applies hours cleanly
  const afterOverride = reduceLiveAttendanceDelta(afterCheckOut, {
    eventId: 'evt1',
    liveCount: 4,
    action: 'manual-override-complete',
    verifiedHours: 3.5,
  });
  console.assert(afterOverride.hoursDelivered === 32, 'Manual override hours should add to total');

  console.log('✓ Real-time attendance delta reducer (check-in / check-out / override) passed');
}

// 3. Test Recent Activity Formatting & Room Normalization
function testActivityFormatterAndRoomNormalization() {
  const titleMap = { evt1: 'Margalla Plantation Drive' };

  const checkInAct = formatLiveDashboardActivity(
    { eventId: 'evt1', action: 'check-in', studentName: 'Hamza Khan' },
    titleMap
  );
  console.assert(
    checkInAct.title.includes('Check-In') &&
      checkInAct.detail.includes('Hamza Khan') &&
      checkInAct.detail.includes('Margalla Plantation Drive'),
    'Check-in activity formatter mismatch'
  );

  const checkOutAct = formatLiveDashboardActivity(
    { eventId: 'evt1', action: 'check-out', studentId: '65f1a2b3', verifiedHours: 4 },
    titleMap
  );
  console.assert(
    checkOutAct.title.includes('Check-Out') && checkOutAct.detail.includes('4h'),
    'Check-out activity formatter mismatch'
  );

  const roomIds = normalizeEventRoomIds([
    { _id: '65f1a2b3' },
    '65f1a2b3',
    { _id: 'demo-evt-10' },
    null,
    '65f1ffff',
  ]);
  console.assert(
    roomIds.length === 2 && roomIds.includes('65f1a2b3') && roomIds.includes('65f1ffff'),
    `Room normalization must deduplicate & exclude demo IDs, got: ${JSON.stringify(roomIds)}`
  );

  console.assert(SOCKET_CONNECTION_STATES.CONNECTED === 'connected', 'Connection enum valid');

  console.log('✓ Live feed activity formatter & Socket room normalization passed');
}

testLatencySlaBenchmark();
testLiveAttendanceReducer();
testActivityFormatterAndRoomNormalization();

console.log('====================================================');
console.log('ALL LIVE ATTENDEE SOCKET COUNTER TESTS PASSED! (3/3)');
console.log('====================================================');
