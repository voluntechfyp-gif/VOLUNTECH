import assert from 'node:assert/strict';
import {
  OVERRIDE_ACTIONS,
  ATTENDEE_STATUSES,
  PRESET_OVERRIDE_REASONS,
  formatAttendeeInitials,
  normalizeAttendeeRecord,
  filterAttendeesByQuery,
  computeRosterCounts,
  validateManualOverrideForm,
  applyManualOverrideMetricsDelta,
} from '../utils/manualOverride.js';
import { DEMO_ROSTER_OVERRIDES } from '../utils/qrAttendance.js';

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

console.log('\nVT-FE-16 NGO Manual Attendance Override Modal Tests\n');

test('formatAttendeeInitials formats full names and fallbacks cleanly', () => {
  assert.equal(formatAttendeeInitials('Michael Chen'), 'MC');
  assert.equal(formatAttendeeInitials('  ayesha   khan '), 'AK');
  assert.equal(formatAttendeeInitials('Zainab'), 'Z');
  assert.equal(formatAttendeeInitials(''), 'V');
});

test('normalizeAttendeeRecord preserves backend populated email and maps statuses', () => {
  const populated = normalizeAttendeeRecord({
    _id: 'rsvp-9001',
    studentId: {
      _id: '65f1a2b3c4d5e6f708090abc',
      name: 'Sara Ahmed',
      email: 'SARA.AHMED@NUST.EDU.PK',
    },
    status: 'Accepted',
  });

  assert.equal(populated.studentId, '65f1a2b3c4d5e6f708090abc');
  assert.equal(populated.rsvpId, 'rsvp-9001');
  assert.equal(populated.name, 'Sara Ahmed');
  assert.equal(populated.email, 'sara.ahmed@nust.edu.pk');
  assert.equal(populated.status, ATTENDEE_STATUSES.PENDING);

  const checkedIn = normalizeAttendeeRecord({ studentId: 'stu-x', name: 'Ali', status: 'CheckedIn' });
  assert.equal(checkedIn.status, ATTENDEE_STATUSES.PRESENT);

  const checkedOut = normalizeAttendeeRecord({
    studentId: 'stu-y',
    name: 'Hina',
    status: 'CheckedOut',
    verifiedHours: 3.5,
  });
  assert.equal(checkedOut.status, ATTENDEE_STATUSES.COMPLETED);
  assert.equal(checkedOut.verifiedHours, 3.5);
});

test('filterAttendeesByQuery searches by name, email, code, and status filter', () => {
  const roster = DEMO_ROSTER_OVERRIDES.map(normalizeAttendeeRecord);

  const byEmail = filterAttendeesByQuery(roster, '@comsats.edu.pk');
  assert.equal(byEmail.length, 1);
  assert.equal(byEmail[0].name, 'Ayesha Khan');

  const byName = filterAttendeesByQuery(roster, 'michael');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].email, 'michael.chen@nust.edu.pk');

  const byCode = filterAttendeesByQuery(roster, 'VOL-319');
  assert.equal(byCode.length, 1);
  assert.equal(byCode[0].name, 'Bilal Raza');

  const pendingSorted = filterAttendeesByQuery(roster, '', 'ALL');
  assert.equal(pendingSorted[0].status, ATTENDEE_STATUSES.PENDING);
  assert.equal(
    pendingSorted[pendingSorted.length - 1].status,
    ATTENDEE_STATUSES.COMPLETED
  );

  const onlyPending = filterAttendeesByQuery(roster, '', ATTENDEE_STATUSES.PENDING);
  assert.ok(onlyPending.every((a) => a.status === ATTENDEE_STATUSES.PENDING));
});

test('computeRosterCounts summarizes all statuses accurately', () => {
  const roster = DEMO_ROSTER_OVERRIDES.map(normalizeAttendeeRecord);
  const counts = computeRosterCounts(roster);
  assert.equal(counts.all, 5);
  assert.equal(counts.pending, 3);
  assert.equal(counts.present, 1);
  assert.equal(counts.completed, 1);
});

test('validateManualOverrideForm enforces studentId, audit reason, and verifiedHours bounds', () => {
  assert.ok(PRESET_OVERRIDE_REASONS.length >= 3);

  const missingStudent = validateManualOverrideForm({
    studentId: '',
    action: OVERRIDE_ACTIONS.CHECK_IN,
    reason: 'Phone died at gate',
  });
  assert.equal(missingStudent.valid, false);
  assert.ok(missingStudent.errors.studentId);

  const blankReason = validateManualOverrideForm({
    studentId: 'stu-1',
    action: OVERRIDE_ACTIONS.CHECK_IN,
    reason: '   ',
  });
  assert.equal(blankReason.valid, false);
  assert.ok(blankReason.errors.reason.includes('required'));

  const shortReason = validateManualOverrideForm({
    studentId: 'stu-1',
    action: OVERRIDE_ACTIONS.CHECK_IN,
    reason: 'abc',
  });
  assert.equal(shortReason.valid, false);

  const invalidHours = validateManualOverrideForm({
    studentId: 'stu-1',
    action: OVERRIDE_ACTIONS.COMPLETE,
    reason: 'Student stayed for entire shift',
    verifiedHours: 30,
  });
  assert.equal(invalidHours.valid, false);
  assert.ok(invalidHours.errors.verifiedHours);

  const validCheckIn = validateManualOverrideForm({
    studentId: 'stu-1',
    action: OVERRIDE_ACTIONS.CHECK_IN,
    reason: '  Student phone battery died at check-in station  ',
  });
  assert.equal(validCheckIn.valid, true);
  assert.deepEqual(validCheckIn.payload, {
    studentId: 'stu-1',
    action: 'check-in',
    reason: 'Student phone battery died at check-in station',
  });

  const validComplete = validateManualOverrideForm({
    studentId: 'stu-2',
    action: OVERRIDE_ACTIONS.COMPLETE,
    reason: 'Indoor GPS drift at exit desk',
    verifiedHours: '4.5',
    defaultHours: 4,
  });
  assert.equal(validComplete.valid, true);
  assert.deepEqual(validComplete.payload, {
    studentId: 'stu-2',
    action: 'complete',
    reason: 'Indoor GPS drift at exit desk',
    verifiedHours: 4.5,
  });
});

test('applyManualOverrideMetricsDelta prevents double-counting across status transitions', () => {
  const initial = { totalCheckedIn: 42, currentlyPresent: 24, checkedOut: 18, manualOverrides: 2 };

  // Pending -> Present
  const afterMarkPresent = applyManualOverrideMetricsDelta(
    initial,
    ATTENDEE_STATUSES.PENDING,
    OVERRIDE_ACTIONS.CHECK_IN,
    false
  );
  assert.deepEqual(afterMarkPresent, {
    totalCheckedIn: 43,
    currentlyPresent: 25,
    checkedOut: 18,
    manualOverrides: 3,
  });

  // Already Present -> Check-In should be idempotent
  const duplicateCheckIn = applyManualOverrideMetricsDelta(
    afterMarkPresent,
    ATTENDEE_STATUSES.PRESENT,
    OVERRIDE_ACTIONS.CHECK_IN,
    true
  );
  assert.deepEqual(duplicateCheckIn, afterMarkPresent);

  // Present (via QR) -> Complete should move from currentlyPresent to checkedOut without incrementing totalCheckedIn
  const presentToComplete = applyManualOverrideMetricsDelta(
    initial,
    ATTENDEE_STATUSES.PRESENT,
    OVERRIDE_ACTIONS.COMPLETE,
    false
  );
  assert.deepEqual(presentToComplete, {
    totalCheckedIn: 42,
    currentlyPresent: 23,
    checkedOut: 19,
    manualOverrides: 3,
  });
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
