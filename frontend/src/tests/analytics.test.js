import assert from 'node:assert/strict';
import {
  ANALYTICS_TIMEFRAMES,
  buildNgoAnalyticsViewModel,
  buildAdminAnalyticsViewModel,
  buildNgoAnalyticsCsv,
  buildAdminOverviewCsv,
} from '../utils/analytics.js';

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

console.log('\nVT-FE-21 NGO & Admin Analytics Dashboards Tests\n');

test('ANALYTICS_TIMEFRAMES exposes 1M, 3M, 6M, and YTD slices', () => {
  assert.deepEqual(
    ANALYTICS_TIMEFRAMES.map((t) => t.id),
    ['1M', '3M', '6M', 'YTD']
  );
});

test('buildNgoAnalyticsViewModel transforms GET /ngo/dashboard/stats and calculates rates', () => {
  const vm = buildNgoAnalyticsViewModel({
    stats: {
      events: { total: 10, published: 4, completed: 6 },
      volunteers: { totalRsvps: 120, accepted: 100, attended: 85 },
      hours: { totalDelivered: 340.5, recordsPendingApproval: 15, recordsApproved: 85 },
    },
    events: [
      {
        _id: 'evt-1',
        title: 'Clean Canal Drive',
        location: { city: 'Lahore' },
        status: 'Published',
        currentVolunteers: 20,
        maxVolunteers: 40,
        hoursAwarded: 4,
      },
    ],
    timeframe: '6M',
  });

  assert.equal(vm.isDemoFallback, false);
  assert.equal(vm.kpis.totalHoursDelivered, 340.5);
  assert.equal(vm.kpis.attendanceRatePercent, 85);
  assert.equal(vm.kpis.approvalRatePercent, 85);
  assert.equal(vm.eventBreakdown.length, 1);
  assert.equal(vm.eventBreakdown[0].fillPercent, 50);
  assert.equal(vm.eventBreakdown[0].estimatedHours, 80);
  assert.equal(vm.trendBars.length, 6);
});

test('buildAdminAnalyticsViewModel normalizes /admin/stats and falls back smoothly in demo mode', () => {
  const demoVm = buildAdminAnalyticsViewModel({});
  assert.equal(demoVm.isDemoFallback, true);
  assert.ok(demoVm.kpis.totalApprovedHours > 0);
  assert.equal(demoVm.badgeBreakdown.length, 3);

  const liveVm = buildAdminAnalyticsViewModel({
    stats: {
      scope: 'University: NUST',
      students: {
        totalRegistered: 500,
        totalApprovedHours: 900,
        totalPendingHours: 100,
        badgesAwarded: { Bronze: 12, Silver: 4, Gold: 1 },
      },
      ngos: { total: 20, approved: 16, pendingVerification: 4 },
      events: { total: 40, active: 10 },
    },
    pendingApprovalRecordsCount: 33,
    timeframe: 'YTD',
  });

  assert.equal(liveVm.isDemoFallback, false);
  assert.equal(liveVm.scope, 'University: NUST');
  assert.equal(liveVm.kpis.totalVolunteerHours, 1000);
  assert.equal(liveVm.kpis.hoursApprovalPercent, 90);
  assert.equal(liveVm.kpis.ngoVerificationPercent, 80);
  assert.equal(liveVm.kpis.totalBadgesAwarded, 17);
  assert.equal(liveVm.kpis.pendingApprovalRecordsCount, 33);
});

test('buildNgoAnalyticsCsv and buildAdminOverviewCsv export RFC-4180 CSV with formula injection protection', () => {
  const ngoVm = buildNgoAnalyticsViewModel({
    stats: {
      events: { total: 1, published: 1, completed: 0 },
      volunteers: { totalRsvps: 10, accepted: 8, attended: 6 },
      hours: { totalDelivered: 24, recordsPendingApproval: 2, recordsApproved: 4 },
    },
    events: [
      {
        _id: 'e-formula',
        title: '=CMD("danger")',
        location: { city: 'Islamabad' },
        currentVolunteers: 5,
        maxVolunteers: 10,
        hoursAwarded: 2,
      },
    ],
  });

  const ngoCsv = buildNgoAnalyticsCsv(ngoVm);
  assert.ok(ngoCsv.includes('Verified Service Hours'));
  assert.ok(ngoCsv.includes('"\'=CMD(""danger"")"'));

  const adminVm = buildAdminAnalyticsViewModel({
    stats: {
      scope: '+EvilOrg',
      students: {
        totalRegistered: 100,
        totalApprovedHours: 250,
        totalPendingHours: 50,
        badgesAwarded: { Bronze: 5, Silver: 1, Gold: 0 },
      },
      ngos: { total: 5, approved: 4, pendingVerification: 1 },
      events: { total: 8, active: 3 },
    },
  });

  const adminCsv = buildAdminOverviewCsv(adminVm);
  assert.ok(adminCsv.includes('Total Approved Hours'));
  assert.ok(adminCsv.includes('"\'+EvilOrg"'));
  assert.ok(adminCsv.includes('Bronze Milestone (50h)'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
