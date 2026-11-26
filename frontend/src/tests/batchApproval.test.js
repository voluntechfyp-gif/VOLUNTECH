import assert from 'node:assert/strict';
import {
  APPROVAL_STATUSES,
  DEMO_APPROVAL_RECORDS,
  normalizeApprovalRecord,
  filterApprovalRecords,
  computeApprovalKpis,
  computeSelectionSummary,
  toggleSelectAllPendingVisible,
  validateDisputeForm,
  buildApprovalsCsvContent,
} from '../utils/batchApproval.js';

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

console.log('\nVT-FE-18 University Admin Batch Approval Dashboard UI Tests\n');

test('normalizeApprovalRecord extracts academic info and flags deviating manual overrides', () => {
  const normalQr = normalizeApprovalRecord({
    _id: 'log-1',
    studentId: { _id: 's1', name: 'Sara Khan', email: 'sara@nust.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: 'NUST-22-01',
      department: 'Computer Science',
      universityName: 'NUST',
    },
    eventId: { _id: 'e1', title: 'Coding Camp', hoursAwarded: 4, location: { city: 'Islamabad' } },
    verifiedHours: 4,
    method: 'qr_totp',
    approvalStatus: 'Pending',
  });

  assert.equal(normalQr.studentInitials, 'SK');
  assert.equal(normalQr.registrationNumber, 'NUST-22-01');
  assert.equal(normalQr.methodLabel, 'QR Scan');
  assert.equal(normalQr.isDurationAnomaly, false);

  const overrideAnomaly = normalizeApprovalRecord({
    _id: 'log-2',
    studentId: { _id: 's2', name: 'Ali Raza' },
    eventId: { _id: 'e2', title: 'Blood Drive', hoursAwarded: 2 },
    verifiedHours: 4.5,
    method: 'manual_override',
    manualOverrideReason: 'Extended shift by coordinator',
    approvalStatus: 'Pending',
  });

  assert.equal(overrideAnomaly.methodLabel, 'Manual Override');
  assert.equal(overrideAnomaly.isDurationAnomaly, true);
});

test('filterApprovalRecords filters by status tab, verification method, department, and search text', () => {
  const records = DEMO_APPROVAL_RECORDS.map(normalizeApprovalRecord);

  const pendingManual = filterApprovalRecords(records, {
    statusFilter: APPROVAL_STATUSES.PENDING,
    methodFilter: 'manual_override',
  });
  assert.equal(pendingManual.length, 2);
  assert.ok(pendingManual.every((r) => r.method === 'manual_override'));

  const byRegNumber = filterApprovalRecords(records, {
    statusFilter: 'ALL',
    searchQuery: 'NUST-21-SE-042',
  });
  assert.equal(byRegNumber.length, 1);
  assert.equal(byRegNumber[0].studentName, 'Fatima Ali');

  const approvedTab = filterApprovalRecords(records, {
    statusFilter: APPROVAL_STATUSES.APPROVED,
  });
  assert.equal(approvedTab.length, 1);
  assert.equal(approvedTab[0].studentName, 'Sana Mir');
});

test('computeApprovalKpis accurately summarizes pending hours, overrides, and anomalies', () => {
  const records = DEMO_APPROVAL_RECORDS.map(normalizeApprovalRecord);
  const kpis = computeApprovalKpis(records);

  assert.equal(kpis.total, 6);
  assert.equal(kpis.pendingCount, 5);
  assert.equal(kpis.approvedCount, 1);
  assert.equal(kpis.pendingHours, 19.5);
  assert.equal(kpis.manualOverrideCount, 2);
  assert.equal(kpis.anomalyCount, 2);
});

test('toggleSelectAllPendingVisible and computeSelectionSummary handle checkboxes and hours cleanly', () => {
  const records = DEMO_APPROVAL_RECORDS.map(normalizeApprovalRecord);
  const visiblePending = filterApprovalRecords(records, {
    statusFilter: APPROVAL_STATUSES.PENDING,
  });

  // Selecting only 1 row yields indeterminate state
  const partialSummary = computeSelectionSummary(visiblePending, records, ['demo-att-101']);
  assert.equal(partialSummary.selectedCount, 1);
  assert.equal(partialSummary.isIndeterminate, true);
  assert.equal(partialSummary.allEligibleVisibleSelected, false);
  assert.equal(partialSummary.totalSelectedHours, 4.5);

  // Select-all picks all 5 pending rows and sums hours accurately (19.5)
  const allSelected = toggleSelectAllPendingVisible(visiblePending, ['demo-att-101']);
  assert.equal(allSelected.length, 5);

  const fullSummary = computeSelectionSummary(visiblePending, records, allSelected);
  assert.equal(fullSummary.isIndeterminate, false);
  assert.equal(fullSummary.allEligibleVisibleSelected, true);
  assert.equal(fullSummary.totalSelectedHours, 19.5);

  // Calling toggle again unselects visible pending rows cleanly
  const cleared = toggleSelectAllPendingVisible(visiblePending, allSelected);
  assert.equal(cleared.length, 0);
});

test('validateDisputeForm enforces non-empty audit reason matching DISPUTE_REASON_REQUIRED', () => {
  const emptyReason = validateDisputeForm({ targetIds: ['demo-att-102'], reason: '   ' });
  assert.equal(emptyReason.valid, false);
  assert.ok(emptyReason.errors.reason.includes('required'));

  const shortReason = validateDisputeForm({ targetIds: ['demo-att-102'], reason: 'bad' });
  assert.equal(shortReason.valid, false);

  const noTargets = validateDisputeForm({ targetIds: [], reason: 'GPS outside 50m fence' });
  assert.equal(noTargets.valid, false);

  const validDispute = validateDisputeForm({
    targetIds: ['demo-att-102', 'demo-att-105'],
    reason: '  GPS logs missing for manual override duration.  ',
  });
  assert.equal(validDispute.valid, true);
  assert.equal(validDispute.cleanedReason, 'GPS logs missing for manual override duration.');
});

test('buildApprovalsCsvContent escapes quotes and neutralizes CSV formula injection', () => {
  const row = normalizeApprovalRecord({
    _id: 'log-csv',
    studentId: { _id: 's', name: '=SUM(A1:A2)' },
    eventId: { _id: 'e', title: 'Community "Health" Camp', hoursAwarded: 3 },
    verifiedHours: 3,
    approvalStatus: 'Pending',
  });

  const csv = buildApprovalsCsvContent([row]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"\'=SUM(A1:A2)"'));
  assert.ok(lines[1].includes('"Community ""Health"" Camp"'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
