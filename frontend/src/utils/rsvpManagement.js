/**
 * Pure utility helpers for NGO Applicant Review Table & Student RSVP Actions (VT-FE-11).
 * Aligned with backend RSVP schema ('Pending', 'Accepted', 'Rejected', 'Withdrawn')
 * and atomic capacity counting.
 */

export const RSVP_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Withdrawn'];

export const RSVP_STATUS_META = {
  Pending: { label: 'Pending', badgeVariant: 'warning' },
  Accepted: { label: 'Approved', badgeVariant: 'success' },
  Rejected: { label: 'Rejected', badgeVariant: 'danger' },
  Withdrawn: { label: 'Withdrawn', badgeVariant: 'neutral' },
};

/**
 * Normalizes applicant records whether returned directly from Mongo RSVP.find()
 * (with populated studentId { _id, name, email }) or hydrated with StudentProfile info.
 */
export function normalizeApplicantRecord(rsvp = {}) {
  const student = typeof rsvp.studentId === 'object' && rsvp.studentId !== null
    ? rsvp.studentId
    : { _id: rsvp.studentId, name: rsvp.studentName || 'Volunteer Student', email: rsvp.studentEmail || '' };

  const name = student.name || 'Volunteer Student';
  const email = student.email || '';
  const university = rsvp.universityName || student.universityName || 'Partner University';
  const department = rsvp.department || student.department || 'Undergraduate Volunteer';
  const graduationYear = rsvp.graduationYear || '2027';
  const aiMatchPercent = typeof rsvp.aiMatchPercent === 'number' ? rsvp.aiMatchPercent : 88;
  const matchedSkills = Array.isArray(rsvp.matchedSkills) && rsvp.matchedSkills.length > 0
    ? rsvp.matchedSkills
    : ['Community Outreach', 'Teamwork'];
  const eventsCount = typeof rsvp.eventsCount === 'number' ? rsvp.eventsCount : 4;
  const verifiedHours = typeof rsvp.verifiedHours === 'number' ? rsvp.verifiedHours : 18;
  const attendanceRate = typeof rsvp.attendanceRate === 'number' ? rsvp.attendanceRate : 95;

  return {
    ...rsvp,
    _id: String(rsvp._id),
    studentName: name,
    studentEmail: email,
    universityName: university,
    department,
    graduationYear,
    aiMatchPercent,
    matchedSkills,
    eventsCount,
    verifiedHours,
    attendanceRate,
    status: rsvp.status || 'Pending',
  };
}

/**
 * Filters applicants by status pill and keyword search
 */
export function filterApplicants(
  applicants = [],
  { searchQuery = '', statusFilter = 'All' } = {}
) {
  const q = String(searchQuery).trim().toLowerCase();
  const normalizedStatus = statusFilter === 'Approved' ? 'Accepted' : statusFilter;

  return applicants.filter((raw) => {
    const app = normalizeApplicantRecord(raw);

    if (normalizedStatus && normalizedStatus !== 'All' && app.status !== normalizedStatus) {
      return false;
    }

    if (q) {
      const haystack = `${app.studentName} ${app.studentEmail} ${app.universityName} ${app.department} ${app.matchedSkills.join(' ')}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Calculates KPI metrics (Max, Approved, Pending, Remaining, Fill %) for an event
 */
export function computeApplicantStats(applicants = [], event = {}) {
  const maxCapacity = Math.max(1, Number(event?.maxVolunteers) || 50);

  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;
  let withdrawnCount = 0;

  for (const app of applicants) {
    if (app.status === 'Accepted') approvedCount++;
    else if (app.status === 'Pending') pendingCount++;
    else if (app.status === 'Rejected') rejectedCount++;
    else if (app.status === 'Withdrawn') withdrawnCount++;
  }

  // Server increments currentVolunteers on Pending+Accepted RSVPs and decrements on Rejected/Withdrawn
  const activeOccupied =
    typeof event?.currentVolunteers === 'number' && applicants.length === 0
      ? event.currentVolunteers
      : approvedCount + pendingCount;

  const filledDisplay = Math.min(maxCapacity, Math.max(0, activeOccupied));
  const remaining = Math.max(0, maxCapacity - filledDisplay);
  const fillPercent = Math.min(100, Math.round((filledDisplay / maxCapacity) * 100));

  return {
    maxCapacity,
    approvedCount,
    pendingCount,
    rejectedCount,
    withdrawnCount,
    filledDisplay,
    remaining,
    fillPercent,
  };
}

/**
 * Groups applicants by university sorted by applicant count descending
 */
export function computeUniversityBreakdown(applicants = []) {
  const counts = {};
  for (const raw of applicants) {
    if (raw.status === 'Rejected' || raw.status === 'Withdrawn') continue;
    const app = normalizeApplicantRecord(raw);
    const uni = app.universityName || 'Partner University';
    counts[uni] = (counts[uni] || 0) + 1;
  }

  return Object.entries(counts)
    .map(([university, count]) => ({ university, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Optimistically applies an Accept/Reject transition & computes atomic volunteer slot delta
 */
export function applyApplicantDecision(applicants = [], rsvpId, decisionStatus) {
  if (!['Accepted', 'Rejected'].includes(decisionStatus)) {
    throw new Error('Decision status must be Accepted or Rejected');
  }

  let capacityDelta = 0;
  const updatedList = applicants.map((item) => {
    if (String(item._id) !== String(rsvpId)) return item;

    const beforeStatus = item.status;
    // Matches rsvpController.js: rejecting an active Pending/Accepted RSVP frees 1 capacity slot
    if (
      decisionStatus === 'Rejected' &&
      beforeStatus !== 'Rejected' &&
      beforeStatus !== 'Withdrawn'
    ) {
      capacityDelta = -1;
    } else if (
      decisionStatus === 'Accepted' &&
      (beforeStatus === 'Rejected' || beforeStatus === 'Withdrawn')
    ) {
      capacityDelta = 1;
    }

    return {
      ...item,
      status: decisionStatus,
      respondedAt: new Date().toISOString(),
    };
  });

  return { updatedList, capacityDelta };
}

/**
 * Determines Student RSVP button presentation and eligibility matching backend rules:
 * - Note: Backend enforces unique index (eventId, studentId) so Withdrawn RSVPs cannot re-apply.
 */
export function getStudentRsvpButtonState({
  rsvpStatus = null,
  currentVolunteers = 0,
  maxVolunteers = 1,
  eventStatus = 'Published',
} = {}) {
  const remaining = Math.max(0, (Number(maxVolunteers) || 1) - (Number(currentVolunteers) || 0));

  if (rsvpStatus === 'Pending' || rsvpStatus === 'Accepted') {
    return {
      mode: 'applied',
      status: rsvpStatus,
      primaryLabel: rsvpStatus === 'Accepted' ? 'Spot Confirmed' : 'Application Pending',
      actionLabel: 'Cancel RSVP',
      canApply: false,
      canWithdraw: true,
      disabled: false,
    };
  }

  if (rsvpStatus === 'Rejected') {
    return {
      mode: 'rejected',
      status: 'Rejected',
      primaryLabel: 'Application Declined',
      actionLabel: 'Application Declined',
      canApply: false,
      canWithdraw: false,
      disabled: true,
    };
  }

  if (rsvpStatus === 'Withdrawn') {
    return {
      mode: 'withdrawn',
      status: 'Withdrawn',
      primaryLabel: 'RSVP Cancelled',
      actionLabel: 'RSVP Withdrawn',
      canApply: false,
      canWithdraw: false,
      disabled: true,
    };
  }

  if (eventStatus !== 'Published') {
    return {
      mode: 'closed',
      status: null,
      primaryLabel: 'Applications Closed',
      actionLabel: 'Registration Closed',
      canApply: false,
      canWithdraw: false,
      disabled: true,
    };
  }

  if (remaining === 0) {
    return {
      mode: 'full',
      status: null,
      primaryLabel: 'Event Full',
      actionLabel: 'No Spots Remaining',
      canApply: false,
      canWithdraw: false,
      disabled: true,
    };
  }

  return {
    mode: 'eligible',
    status: null,
    primaryLabel: 'Apply Now',
    actionLabel: 'Apply Now',
    canApply: true,
    canWithdraw: false,
    disabled: false,
  };
}

/**
 * Escapes CSV values safely and generates downloadable RFC-4180 CSV content
 */
export function buildApplicantsCsv(applicants = [], eventTitle = 'Event') {
  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Event',
    'Student Name',
    'Email',
    'University',
    'Department',
    'AI Match %',
    'Matched Skills',
    'Status',
    'Applied At',
  ];

  const rows = applicants.map((raw) => {
    const app = normalizeApplicantRecord(raw);
    return [
      eventTitle,
      app.studentName,
      app.studentEmail,
      app.universityName,
      app.department,
      `${app.aiMatchPercent}%`,
      app.matchedSkills.join(' | '),
      app.status,
      app.appliedAt ? new Date(app.appliedAt).toISOString() : '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

// ── Seeded Fallback Datasets for Demo & Offline Testing ──────────────────────

export const DEMO_NGO_MANAGED_EVENTS = [
  {
    _id: 'demo-evt-10',
    title: 'Community Coding Bootcamp 2026',
    category: 'Technical',
    status: 'Published',
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 6 * 3600 * 1000).toISOString(),
    location: { city: 'Lahore', address: 'Tech Hub, Gulberg III' },
    maxVolunteers: 50,
    currentVolunteers: 34,
    hoursAwarded: 6.0,
    isRestrictedManualApproval: true,
  },
  {
    _id: 'demo-evt-09',
    title: 'City Park Cleanup & Plantation Drive',
    category: 'Environmental',
    status: 'Published',
    startDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000).toISOString(),
    location: { city: 'Islamabad', address: 'F-9 Fatima Jinnah Park' },
    maxVolunteers: 50,
    currentVolunteers: 45,
    hoursAwarded: 4.0,
    isRestrictedManualApproval: true,
  },
];

export const DEMO_APPLICANTS_LIST = [
  {
    _id: 'rsvp-demo-1',
    eventId: 'demo-evt-10',
    studentId: { _id: 'stu-1', name: 'Ahmed Hassan', email: 'ahmed.hassan@uaf.edu.pk' },
    universityName: 'Univ. of Agriculture Faisalabad',
    department: 'Software Engineering',
    graduationYear: '2027',
    aiMatchPercent: 95,
    matchedSkills: ['Programming', 'Leadership', 'Web Development'],
    eventsCount: 18,
    verifiedHours: 74,
    attendanceRate: 98,
    status: 'Pending',
    appliedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    _id: 'rsvp-demo-2',
    eventId: 'demo-evt-10',
    studentId: { _id: 'stu-2', name: 'Fatima Ali', email: 'fatima.ali@nust.edu.pk' },
    universityName: 'NUST Islamabad',
    department: 'Computer Science',
    graduationYear: '2026',
    aiMatchPercent: 92,
    matchedSkills: ['Python', 'STEM Mentorship', 'Teaching'],
    eventsCount: 14,
    verifiedHours: 56,
    attendanceRate: 96,
    status: 'Pending',
    appliedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
  },
  {
    _id: 'rsvp-demo-3',
    eventId: 'demo-evt-10',
    studentId: { _id: 'stu-3', name: 'Bilal Raza', email: 'bilal.raza@nu.edu.pk' },
    universityName: 'FAST Lahore',
    department: 'Software Engineering',
    graduationYear: '2027',
    aiMatchPercent: 89,
    matchedSkills: ['Web Development', 'Event Coordination'],
    eventsCount: 9,
    verifiedHours: 38,
    attendanceRate: 91,
    status: 'Accepted',
    appliedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    _id: 'rsvp-demo-4',
    eventId: 'demo-evt-10',
    studentId: { _id: 'stu-4', name: 'Sarah Jenkins', email: 'sarah.j@lums.edu.pk' },
    universityName: 'LUMS Lahore',
    department: 'Data Science',
    graduationYear: '2026',
    aiMatchPercent: 84,
    matchedSkills: ['Python', 'Teaching'],
    eventsCount: 11,
    verifiedHours: 48,
    attendanceRate: 84,
    status: 'Accepted',
    appliedAt: new Date(Date.now() - 30 * 3600 * 1000).toISOString(),
  },
  {
    _id: 'rsvp-demo-5',
    eventId: 'demo-evt-10',
    studentId: { _id: 'stu-5', name: 'Zainab Tariq', email: 'zainab.t@comsats.edu.pk' },
    universityName: 'NUST Islamabad',
    department: 'Electrical Engineering',
    graduationYear: '2028',
    aiMatchPercent: 72,
    matchedSkills: ['First Aid'],
    eventsCount: 3,
    verifiedHours: 12,
    attendanceRate: 90,
    status: 'Rejected',
    appliedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
  },
];

export const DEMO_STUDENT_APPLICATIONS = [
  {
    _id: 'stu-rsvp-1',
    status: 'Accepted',
    appliedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    eventId: {
      _id: 'demo-evt-10',
      title: 'Community Coding Bootcamp 2026',
      status: 'Published',
      startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 6 * 3600 * 1000).toISOString(),
      location: { address: 'Downtown Library / Tech Hub', city: 'Lahore' },
      hoursAwarded: 6.0,
      organizationName: 'TechForGood NGO',
    },
  },
  {
    _id: 'stu-rsvp-2',
    status: 'Pending',
    appliedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    eventId: {
      _id: 'demo-evt-09',
      title: 'Weekend Community Garden Restoration & Sapling Drive',
      status: 'Published',
      startDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000).toISOString(),
      location: { address: 'Trail 5 Parking Area, Margalla Hills', city: 'Islamabad' },
      hoursAwarded: 4.0,
      organizationName: 'Edhi Foundation Pakistan',
    },
  },
  {
    _id: 'stu-rsvp-3',
    status: 'Accepted',
    appliedAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
    eventId: {
      _id: 'demo-evt-completed',
      title: 'Beach Cleanup & Plastics Audit 2026',
      status: 'Completed',
      startDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000).toISOString(),
      location: { address: 'Clifton Sea View Promenade', city: 'Karachi' },
      hoursAwarded: 4.0,
      organizationName: 'GreenEarth Alliance',
    },
  },
];
