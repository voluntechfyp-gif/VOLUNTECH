import assert from 'node:assert/strict';
import {
  MILESTONE_BADGE_DEFINITIONS,
  evaluateMilestoneBadges,
  computeVerifiedHoursRingData,
  computeCategoryImpactBreakdown,
  buildStudentPortfolioViewModel,
  buildTranscriptVerificationUrl,
} from '../utils/studentPortfolio.js';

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

console.log('\nVT-FE-19 Student Portfolio, Badges & Transcript Download UI Tests\n');

test('Milestone definitions match backend Bronze 50h, Silver 100h, Gold 200h thresholds', () => {
  assert.deepEqual(
    MILESTONE_BADGE_DEFINITIONS.map((b) => ({ name: b.name, hours: b.hoursThreshold })),
    [
      { name: 'Bronze', hours: 50 },
      { name: 'Silver', hours: 100 },
      { name: 'Gold', hours: 200 },
    ]
  );
});

test('evaluateMilestoneBadges accurately transitions unlocked, in_progress, and locked tiers', () => {
  const starter = evaluateMilestoneBadges(15, []);
  assert.equal(starter[0].state, 'in_progress');
  assert.equal(starter[0].progressPercent, 30);
  assert.equal(starter[0].hoursRemaining, 35);
  assert.equal(starter[1].state, 'locked');
  assert.equal(starter[2].state, 'locked');

  const silverChase = evaluateMilestoneBadges(52, [
    { name: 'Bronze', hoursThreshold: 50, awardedAt: '2025-10-12T00:00:00.000Z' },
  ]);
  assert.equal(silverChase[0].unlocked, true);
  assert.equal(silverChase[0].awardedAt, '2025-10-12T00:00:00.000Z');
  assert.equal(silverChase[1].unlocked, false);
  assert.equal(silverChase[1].state, 'in_progress');
  assert.equal(silverChase[1].hoursRemaining, 48);

  const goldUnlocked = evaluateMilestoneBadges(210, []);
  assert.ok(goldUnlocked.every((b) => b.unlocked && b.state === 'unlocked'));
});

test('computeVerifiedHoursRingData computes SVG circumference and strokeDashoffset cleanly', () => {
  const zeroRing = computeVerifiedHoursRingData(0, 5, 50);
  assert.equal(zeroRing.progressPercent, 0);
  assert.equal(zeroRing.strokeDashoffset, zeroRing.circumference);
  assert.equal(zeroRing.targetHours, 50);
  assert.equal(zeroRing.pendingHours, 5);

  const halfwaySilver = computeVerifiedHoursRingData(50, 0, 50);
  assert.equal(halfwaySilver.targetHours, 100);
  assert.equal(halfwaySilver.progressPercent, 50);
  assert.ok(Math.abs(halfwaySilver.strokeDashoffset - halfwaySilver.circumference / 2) < 0.1);

  const maxGold = computeVerifiedHoursRingData(250, 0, 50);
  assert.equal(maxGold.progressPercent, 100);
  assert.equal(maxGold.strokeDashoffset, 0);
});

test('computeCategoryImpactBreakdown totals category hours and calculates share percentages', () => {
  const breakdown = computeCategoryImpactBreakdown([
    { category: 'Education', hoursAwarded: 20 },
    { category: 'Technical', hoursAwarded: 15 },
    { category: 'Education', hoursAwarded: 5 },
  ]);

  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].category, 'Education');
  assert.equal(breakdown[0].hours, 25);
  assert.equal(breakdown[0].sharePercent, 63);
  assert.equal(breakdown[1].category, 'Technical');
  assert.equal(breakdown[1].hours, 15);
});

test('buildStudentPortfolioViewModel integrates real profile data and provides safe demo fallback', () => {
  const demoVm = buildStudentPortfolioViewModel({});
  assert.equal(demoVm.isDemoFallback, true);
  assert.ok(demoVm.approvedHours > 0);
  assert.ok(demoVm.badges.some((b) => b.unlocked));
  assert.ok(demoVm.verifiedEvents.length > 0);

  const liveVm = buildStudentPortfolioViewModel({
    user: { _id: 'usr1234567890abcdef', name: 'Amina Tariq' },
    profile: {
      universityName: 'NUST',
      registrationNumber: 'NUST-22-CS-99',
      department: 'Computer Science',
      city: 'Islamabad',
      totalApprovedHours: 105,
      totalPendingHours: 4,
      badges: [{ name: 'Bronze', hoursThreshold: 50 }, { name: 'Silver', hoursThreshold: 100 }],
    },
    rsvps: [
      {
        _id: 'rsvp-1',
        status: 'Accepted',
        eventId: {
          title: 'Campus Coding Camp',
          hoursAwarded: 6,
          ngoProfileId: { organizationName: 'CodeBridge' },
          endDate: '2026-01-10T10:00:00.000Z',
        },
      },
    ],
  });

  assert.equal(liveVm.isDemoFallback, false);
  assert.equal(liveVm.studentName, 'Amina Tariq');
  assert.equal(liveVm.initials, 'AT');
  assert.equal(liveVm.unlockedBadgesCount, 2);
  assert.equal(liveVm.ring.targetHours, 200);
  assert.equal(liveVm.verifiedEvents[0].organizationName, 'CodeBridge');
});

test('buildTranscriptVerificationUrl encodes tracking UUID cleanly', () => {
  const url = buildTranscriptVerificationUrl('VT-2026-ABCDEF');
  assert.ok(url.endsWith('/api/v1/portfolio/verify/VT-2026-ABCDEF'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
