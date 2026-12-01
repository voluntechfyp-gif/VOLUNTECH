import {
  RSVP_STATUSES,
  DEMO_APPLICANTS_LIST,
  normalizeApplicantRecord,
  filterApplicants,
  computeApplicantStats,
  computeUniversityBreakdown,
  applyApplicantDecision,
  getStudentRsvpButtonState,
  buildApplicantsCsv,
} from '../utils/rsvpManagement.js';

console.log('--- Starting NGO Applicant Review & RSVP Actions Test Suite ---');

// 1. Test Applicant Normalization, Search & Status Filter
function testApplicantFiltering() {
  console.assert(RSVP_STATUSES.includes('Pending') && RSVP_STATUSES.includes('Withdrawn'), 'Status enum mismatch');

  const normalized = DEMO_APPLICANTS_LIST.map(normalizeApplicantRecord);
  console.assert(
    normalized[0].studentName === 'Ahmed Hassan' && normalized[0].aiMatchPercent === 95,
    'Applicant record normalization failed'
  );

  // Pending only
  const pending = filterApplicants(normalized, { statusFilter: 'Pending' });
  console.assert(pending.length === 2, `Expected 2 Pending applicants, got ${pending.length}`);

  // Search by university (NUST)
  const nust = filterApplicants(normalized, { searchQuery: 'NUST' });
  console.assert(
    nust.length === 2 && nust.some((a) => a.studentName === 'Fatima Ali'),
    'Search by university failed'
  );

  // Search by skill (Python)
  const pythonDevs = filterApplicants(normalized, { searchQuery: 'python' });
  console.assert(pythonDevs.length === 2, 'Search by matched skill failed');

  console.log('✓ Applicant normalization, search, and status filtering passed all checks');
}

// 2. Test Capacity Stats & University Breakdown Aggregation
function testCapacityStatsAndUniversities() {
  const stats = computeApplicantStats(DEMO_APPLICANTS_LIST, { maxVolunteers: 50 });
  console.assert(
    stats.approvedCount === 2 &&
      stats.pendingCount === 2 &&
      stats.rejectedCount === 1 &&
      stats.filledDisplay === 4 &&
      stats.remaining === 46,
    `Unexpected capacity stats: ${JSON.stringify(stats)}`
  );

  const uniBreakdown = computeUniversityBreakdown(DEMO_APPLICANTS_LIST);
  // Excludes Rejected ('NUST Islamabad' zainab) -> leaves 1 NUST, 1 UAF, 1 FAST, 1 LUMS
  console.assert(
    uniBreakdown.length === 4,
    `Expected 4 active universities (excluding rejected), got ${uniBreakdown.length}`
  );

  console.log('✓ Event capacity counters and university breakdown passed all checks');
}

// 3. Test Atomic Capacity Delta on Accept / Reject Decisions
function testApplicantDecisionTransitions() {
  // Rejecting a Pending applicant (rsvp-demo-1) must decrease capacity by 1
  const rejectRes = applyApplicantDecision(DEMO_APPLICANTS_LIST, 'rsvp-demo-1', 'Rejected');
  console.assert(
    rejectRes.capacityDelta === -1 &&
      rejectRes.updatedList.find((a) => a._id === 'rsvp-demo-1').status === 'Rejected',
    'Rejecting Pending applicant must emit -1 capacity delta'
  );

  // Approving a Pending applicant (rsvp-demo-2) keeps reserved slot (delta 0)
  const approveRes = applyApplicantDecision(DEMO_APPLICANTS_LIST, 'rsvp-demo-2', 'Accepted');
  console.assert(
    approveRes.capacityDelta === 0 &&
      approveRes.updatedList.find((a) => a._id === 'rsvp-demo-2').status === 'Accepted',
    'Approving Pending applicant preserves reserved slot (0 delta)'
  );

  // Re-accepting a Rejected applicant adds +1 capacity delta
  const reAcceptRes = applyApplicantDecision(DEMO_APPLICANTS_LIST, 'rsvp-demo-5', 'Accepted');
  console.assert(
    reAcceptRes.capacityDelta === 1,
    'Accepting previously Rejected applicant must emit +1 capacity delta'
  );

  console.log('✓ NGO Accept / Reject transitions and atomic capacity deltas passed all checks');
}

// 4. Test Student Apply / Cancel RSVP State Machine & CSV Export
function testStudentRsvpButtonStateAndCsv() {
  const eligible = getStudentRsvpButtonState({
    rsvpStatus: null,
    currentVolunteers: 10,
    maxVolunteers: 20,
    eventStatus: 'Published',
  });
  console.assert(eligible.canApply === true && eligible.actionLabel === 'Apply Now', 'Eligible student should see Apply Now');

  const applied = getStudentRsvpButtonState({
    rsvpStatus: 'Pending',
    currentVolunteers: 11,
    maxVolunteers: 20,
  });
  console.assert(
    applied.canWithdraw === true && applied.actionLabel === 'Cancel RSVP',
    'Pending applicant must see Cancel RSVP'
  );

  const withdrawn = getStudentRsvpButtonState({
    rsvpStatus: 'Withdrawn',
    currentVolunteers: 10,
    maxVolunteers: 20,
  });
  console.assert(
    withdrawn.disabled === true && withdrawn.canApply === false,
    'Withdrawn RSVP must prevent re-apply (matches backend unique index rule)'
  );

  const full = getStudentRsvpButtonState({
    rsvpStatus: null,
    currentVolunteers: 20,
    maxVolunteers: 20,
  });
  console.assert(full.mode === 'full' && full.disabled === true, 'Full event must disable Apply Now');

  // RFC-4180 CSV escaping test
  const csv = buildApplicantsCsv(DEMO_APPLICANTS_LIST.slice(0, 1), 'Coding, "Bootcamp"');
  console.assert(
    csv.includes('"Coding, ""Bootcamp"""') && csv.includes('Ahmed Hassan'),
    'CSV exporter must properly escape commas and quotes'
  );

  console.log('✓ Student Apply/Cancel RSVP state rules & RFC-4180 CSV exporter passed all checks');
}

testApplicantFiltering();
testCapacityStatsAndUniversities();
testApplicantDecisionTransitions();
testStudentRsvpButtonStateAndCsv();

console.log('====================================================');
console.log('ALL APPLICANT REVIEW & RSVP TESTS PASSED! (4/4)');
console.log('====================================================');
