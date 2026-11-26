/**
 * Pure Utilities for University Admin Batch Approval Dashboard (VT-FE-18)
 * Handles backend AttendanceLog normalization, multi-row checkbox selection,
 * dispute reason validation matching VT-BE-20, anomaly detection, and CSV export.
 */

export const APPROVAL_STATUSES = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  DISPUTED: 'Disputed',
};

export const APPROVAL_STATUS_TABS = [
  { key: APPROVAL_STATUSES.PENDING, label: 'Pending' },
  { key: APPROVAL_STATUSES.APPROVED, label: 'Approved' },
  { key: APPROVAL_STATUSES.DISPUTED, label: 'Disputed' },
  { key: 'ALL', label: 'All Records' },
];

export const METHOD_FILTERS = [
  { key: 'ALL', label: 'All Methods' },
  { key: 'qr_totp', label: 'QR Scan' },
  { key: 'manual_override', label: 'Manual Override' },
];

export const PRESET_DISPUTE_REASONS = [
  'Student GPS coordinates absent or outside 50m venue geofence',
  'Manual override hours exceed scheduled event shift duration',
  'Duplicate or conflicting check-in record for overlapping shifts',
  'Missing NGO coordinator signature or field verification notes',
];

export const DEMO_APPROVAL_RECORDS = [
  {
    _id: 'demo-att-101',
    studentId: { _id: 'stu-101', name: 'Ahmed Hassan', email: 'ahmed.hassan@uaf.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: '2022-AG-8104',
      department: 'Computer Science',
      universityName: 'UAF',
    },
    eventId: {
      _id: 'evt-101',
      title: 'Community Coding Bootcamp',
      hoursAwarded: 4.5,
      location: { city: 'Islamabad' },
    },
    organizationName: 'Helping Hands Foundation',
    verifiedHours: 4.5,
    method: 'qr_totp',
    distanceMeters: 18,
    accuracy: 9,
    approvalStatus: 'Pending',
    checkInAt: new Date(Date.now() - 26 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 21.5 * 3600000).toISOString(),
  },
  {
    _id: 'demo-att-102',
    studentId: { _id: 'stu-102', name: 'Fatima Ali', email: 'fatima.ali@nust.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: 'NUST-21-SE-042',
      department: 'Software Engineering',
      universityName: 'NUST',
    },
    eventId: {
      _id: 'evt-102',
      title: 'Medical Awareness Camp',
      hoursAwarded: 1.5,
      location: { city: 'Rawalpindi' },
    },
    organizationName: 'Care Pakistan',
    verifiedHours: 3.0,
    method: 'manual_override',
    manualOverrideReason: 'Student phone battery died before check-out QR scan',
    approvalStatus: 'Pending',
    checkInAt: new Date(Date.now() - 30 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 27 * 3600000).toISOString(),
  },
  {
    _id: 'demo-att-103',
    studentId: { _id: 'stu-103', name: 'Zainab Syed', email: 'zainab.syed@lums.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: 'LUMS-23-CS-119',
      department: 'Environmental Science',
      universityName: 'LUMS',
    },
    eventId: {
      _id: 'evt-103',
      title: 'Tree Plantation Drive',
      hoursAwarded: 5.0,
      location: { city: 'Lahore' },
    },
    organizationName: 'Green Earth Initiative',
    verifiedHours: 5.0,
    method: 'qr_totp',
    distanceMeters: 11,
    accuracy: 7,
    approvalStatus: 'Pending',
    checkInAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 43 * 3600000).toISOString(),
  },
  {
    _id: 'demo-att-104',
    studentId: { _id: 'stu-104', name: 'Omar Khan', email: 'omar.khan@fast.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: '22I-1045',
      department: 'Data Science',
      universityName: 'FAST',
    },
    eventId: {
      _id: 'evt-104',
      title: 'Food Drive Logistics',
      hoursAwarded: 2.5,
      location: { city: 'Islamabad' },
    },
    organizationName: 'Rizq Foundation',
    verifiedHours: 2.5,
    method: 'qr_totp',
    distanceMeters: 24,
    accuracy: 12,
    approvalStatus: 'Pending',
    checkInAt: new Date(Date.now() - 54 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 51.5 * 3600000).toISOString(),
  },
  {
    _id: 'demo-att-105',
    studentId: { _id: 'stu-105', name: 'Hamza Tariq', email: 'hamza.tariq@comsats.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: 'FA21-BCS-088',
      department: 'Computer Science',
      universityName: 'COMSATS',
    },
    eventId: {
      _id: 'evt-105',
      title: 'Winter Blanket Distribution',
      hoursAwarded: 2.0,
      location: { city: 'Islamabad' },
    },
    organizationName: 'Al-Khidmat Foundation',
    verifiedHours: 4.5,
    method: 'manual_override',
    manualOverrideReason: 'NGO coordinator extended unloading shift indoors',
    approvalStatus: 'Pending',
    checkInAt: new Date(Date.now() - 72 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 67.5 * 3600000).toISOString(),
  },
  {
    _id: 'demo-att-106',
    studentId: { _id: 'stu-106', name: 'Sana Mir', email: 'sana.mir@nust.edu.pk' },
    studentAcademicInfo: {
      registrationNumber: 'NUST-22-EE-017',
      department: 'Electrical Engineering',
      universityName: 'NUST',
    },
    eventId: {
      _id: 'evt-106',
      title: 'Clean Canal Campaign',
      hoursAwarded: 3.5,
      location: { city: 'Lahore' },
    },
    organizationName: 'WWF Pakistan',
    verifiedHours: 3.5,
    method: 'qr_totp',
    distanceMeters: 9,
    accuracy: 6,
    approvalStatus: 'Approved',
    checkInAt: new Date(Date.now() - 96 * 3600000).toISOString(),
    checkOutAt: new Date(Date.now() - 92.5 * 3600000).toISOString(),
  },
];

/**
 * Extracts 2-letter uppercase initials cleanly.
 */
export function getInitials(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return 'ST';
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/**
 * Normalizes a backend AttendanceLog from GET /api/v1/university/approvals
 * or demo item into a flat, consistent table record.
 */
export function normalizeApprovalRecord(raw = {}, index = 0) {
  const studentObj = raw.studentId && typeof raw.studentId === 'object' ? raw.studentId : null;
  const eventObj = raw.eventId && typeof raw.eventId === 'object' ? raw.eventId : null;
  const acad = raw.studentAcademicInfo || {};

  const studentName = studentObj?.name || raw.studentName || `Student #${index + 1}`;
  const studentEmail = studentObj?.email || raw.studentEmail || '';
  const eventTitle = eventObj?.title || raw.eventTitle || 'Volunteering Initiative';
  const scheduledHours = Number(eventObj?.hoursAwarded ?? raw.scheduledHours ?? raw.verifiedHours ?? 0);
  const verifiedHours = Math.max(0, Number(raw.verifiedHours ?? scheduledHours ?? 0));

  const method = raw.method === 'manual_override' ? 'manual_override' : 'qr_totp';
  const rawStatus = String(raw.approvalStatus || APPROVAL_STATUSES.PENDING);
  const approvalStatus = [
    APPROVAL_STATUSES.PENDING,
    APPROVAL_STATUSES.APPROVED,
    APPROVAL_STATUSES.DISPUTED,
  ].includes(rawStatus)
    ? rawStatus
    : APPROVAL_STATUSES.PENDING;

  const isDurationAnomaly =
    method === 'manual_override' &&
    scheduledHours > 0 &&
    verifiedHours > scheduledHours * 1.25;

  return {
    _id: String(raw._id || `att-${index + 1}`),
    studentId: String(studentObj?._id || raw.studentId || ''),
    studentName,
    studentInitials: getInitials(studentName),
    studentEmail,
    registrationNumber: acad.registrationNumber || raw.registrationNumber || 'REG-N/A',
    department: acad.department || raw.department || 'General Studies',
    universityName: acad.universityName || raw.universityName || 'Partner University',
    eventId: String(eventObj?._id || raw.eventId || ''),
    eventTitle,
    city: eventObj?.location?.city || raw.city || 'Islamabad',
    ngoName:
      raw.organizationName ||
      eventObj?.ngoProfileId?.organizationName ||
      raw.ngoName ||
      'Partner NGO',
    verifiedHours: Number(verifiedHours.toFixed(1)),
    scheduledHours: Number(scheduledHours.toFixed(1)),
    method,
    methodLabel: method === 'manual_override' ? 'Manual Override' : 'QR Scan',
    manualOverrideReason: raw.manualOverrideReason || '',
    disputeReason: raw.disputeReason || '',
    distanceMeters: Number.isFinite(Number(raw.distanceMeters)) ? Number(raw.distanceMeters) : null,
    accuracy: Number.isFinite(Number(raw.accuracy)) ? Number(raw.accuracy) : null,
    checkInAt: raw.checkInAt || null,
    checkOutAt: raw.checkOutAt || null,
    approvalStatus,
    isDurationAnomaly,
  };
}

/**
 * Filters approval records by status tab, verification method, department, and text search.
 */
export function filterApprovalRecords(
  records = [],
  {
    statusFilter = APPROVAL_STATUSES.PENDING,
    methodFilter = 'ALL',
    departmentFilter = 'ALL',
    searchQuery = '',
  } = {}
) {
  const q = String(searchQuery || '').trim().toLowerCase();

  return records.filter((rec) => {
    if (statusFilter !== 'ALL' && rec.approvalStatus !== statusFilter) {
      return false;
    }
    if (methodFilter !== 'ALL' && rec.method !== methodFilter) {
      return false;
    }
    if (departmentFilter !== 'ALL' && rec.department !== departmentFilter) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      rec.studentName,
      rec.studentEmail,
      rec.registrationNumber,
      rec.department,
      rec.eventTitle,
      rec.ngoName,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

/**
 * Aggregates live KPI stats across the approval table dataset.
 */
export function computeApprovalKpis(records = []) {
  return records.reduce(
    (acc, rec) => {
      acc.total += 1;
      if (rec.approvalStatus === APPROVAL_STATUSES.PENDING) {
        acc.pendingCount += 1;
        acc.pendingHours = Number((acc.pendingHours + rec.verifiedHours).toFixed(1));
      } else if (rec.approvalStatus === APPROVAL_STATUSES.APPROVED) {
        acc.approvedCount += 1;
        acc.approvedHours = Number((acc.approvedHours + rec.verifiedHours).toFixed(1));
      } else if (rec.approvalStatus === APPROVAL_STATUSES.DISPUTED) {
        acc.disputedCount += 1;
      }

      if (rec.method === 'manual_override') {
        acc.manualOverrideCount += 1;
      }
      if (rec.isDurationAnomaly && rec.approvalStatus === APPROVAL_STATUSES.PENDING) {
        acc.anomalyCount += 1;
      }
      return acc;
    },
    {
      total: 0,
      pendingCount: 0,
      approvedCount: 0,
      disputedCount: 0,
      pendingHours: 0,
      approvedHours: 0,
      manualOverrideCount: 0,
      anomalyCount: 0,
    }
  );
}

/**
 * Computes selection state and verified hour totals for the sticky Batch Action Bar.
 */
export function computeSelectionSummary(visibleRecords = [], allRecords = [], selectedIds = []) {
  const selectedSet = new Set(selectedIds.map(String));
  const eligibleVisible = visibleRecords.filter(
    (rec) => rec.approvalStatus === APPROVAL_STATUSES.PENDING
  );

  const selectedVisibleCount = eligibleVisible.filter((rec) =>
    selectedSet.has(rec._id)
  ).length;

  const allEligibleVisibleSelected =
    eligibleVisible.length > 0 && selectedVisibleCount === eligibleVisible.length;

  const isIndeterminate =
    selectedVisibleCount > 0 && selectedVisibleCount < eligibleVisible.length;

  const totalSelectedHours = allRecords
    .filter((rec) => selectedSet.has(rec._id))
    .reduce((sum, rec) => sum + (Number(rec.verifiedHours) || 0), 0);

  return {
    selectedCount: selectedSet.size,
    eligibleVisibleCount: eligibleVisible.length,
    allEligibleVisibleSelected,
    isIndeterminate,
    totalSelectedHours: Number(totalSelectedHours.toFixed(1)),
  };
}

/**
 * Toggles select-all on visible Pending records cleanly without dropping off-filter selections.
 */
export function toggleSelectAllPendingVisible(visibleRecords = [], currentSelectedIds = []) {
  const eligibleIds = visibleRecords
    .filter((rec) => rec.approvalStatus === APPROVAL_STATUSES.PENDING)
    .map((rec) => rec._id);

  if (eligibleIds.length === 0) return currentSelectedIds;

  const currentSet = new Set(currentSelectedIds.map(String));
  const allAlreadySelected = eligibleIds.every((id) => currentSet.has(id));

  if (allAlreadySelected) {
    const eligibleSet = new Set(eligibleIds);
    return currentSelectedIds.filter((id) => !eligibleSet.has(String(id)));
  }

  eligibleIds.forEach((id) => currentSet.add(id));
  return Array.from(currentSet);
}

/**
 * Validates dispute submission inputs matching backend DISPUTE_REASON_REQUIRED rules.
 */
export function validateDisputeForm({ targetIds = [], reason = '' } = {}) {
  const errors = {};
  const ids = Array.isArray(targetIds) ? targetIds.filter(Boolean) : [];
  if (ids.length === 0) {
    errors.targetIds = 'At least one attendance record must be selected.';
  }

  const trimmed = String(reason || '').trim();
  if (!trimmed) {
    errors.reason = 'A dispute reason is required for the institutional AuditLog.';
  } else if (trimmed.length < 5) {
    errors.reason = 'Dispute reason must be at least 5 characters long.';
  } else if (trimmed.length > 300) {
    errors.reason = 'Dispute reason cannot exceed 300 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleanedReason: trimmed,
  };
}

/**
 * Generates RFC-4180 CSV content for the currently filtered university attendance records.
 */
export function buildApprovalsCsvContent(records = []) {
  const headers = [
    'Attendance ID',
    'Student Name',
    'Registration Number',
    'Department',
    'Event Initiative',
    'Partner NGO',
    'Verified Hours',
    'Verification Method',
    'Status',
    'Notes',
  ];

  const escapeCsvCell = (val) => {
    const str = String(val ?? '');
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...records.map((r) =>
      [
        r._id,
        r.studentName,
        r.registrationNumber,
        r.department,
        r.eventTitle,
        r.ngoName,
        r.verifiedHours,
        r.methodLabel,
        r.approvalStatus,
        r.disputeReason || r.manualOverrideReason || '',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return lines.join('\n');
}
