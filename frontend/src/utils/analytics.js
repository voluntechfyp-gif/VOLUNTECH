/**
 * Pure Analytics Helpers & CSV Exporters for NGO & University Admin Dashboards (VT-FE-21)
 * Normalizes /api/v1/ngo/dashboard/stats and /api/v1/admin/stats payloads,
 * scales timeframe charts, and builds RFC-4180 formula-safe CSV exports.
 */

export const ANALYTICS_TIMEFRAMES = [
  { id: '1M', label: '1M', multiplier: 0.35 },
  { id: '3M', label: '3M', multiplier: 0.65 },
  { id: '6M', label: '6M', multiplier: 0.85 },
  { id: 'YTD', label: 'YTD', multiplier: 1.0 },
];

export const DEMO_NGO_STATS = {
  events: { total: 52, published: 12, completed: 40 },
  volunteers: { totalRsvps: 1480, accepted: 1248, attended: 1092 },
  hours: { totalDelivered: 18540, recordsPendingApproval: 48, recordsApproved: 1044 },
};

export const DEMO_NGO_EVENT_BREAKDOWN = [
  {
    _id: 'demo-evt-10',
    title: 'Urban Forest Revitalization',
    city: 'Islamabad',
    currentVolunteers: 32,
    maxVolunteers: 50,
    hoursAwarded: 4,
    status: 'Published',
  },
  {
    _id: 'demo-evt-09',
    title: 'Weekend Community Garden Restoration',
    city: 'Islamabad',
    currentVolunteers: 46,
    maxVolunteers: 50,
    hoursAwarded: 4,
    status: 'Completed',
  },
  {
    _id: 'demo-evt-08',
    title: 'Lahore Digital Literacy & Python Camp',
    city: 'Lahore',
    currentVolunteers: 18,
    maxVolunteers: 20,
    hoursAwarded: 5,
    status: 'Published',
  },
  {
    _id: 'demo-evt-07',
    title: 'Emergency First Aid & Triage Workshop',
    city: 'Rawalpindi',
    currentVolunteers: 30,
    maxVolunteers: 30,
    hoursAwarded: 6,
    status: 'Completed',
  },
];

export const DEMO_ADMIN_STATS = {
  scope: 'University: National University of Sciences & Technology (NUST)',
  students: {
    totalRegistered: 4820,
    totalApprovedHours: 38450,
    totalPendingHours: 1420,
    badgesAwarded: { Bronze: 642, Silver: 218, Gold: 74 },
  },
  ngos: {
    total: 94,
    approved: 78,
    pendingVerification: 16,
  },
  events: {
    total: 312,
    active: 44,
  },
};

export const DEMO_TOP_NGOS = [
  { name: 'Helping Hands Foundation', city: 'Islamabad', hoursLogged: 14200, events: 42, attendanceRate: 96 },
  { name: 'Care Pakistan Trust', city: 'Rawalpindi', hoursLogged: 11850, events: 35, attendanceRate: 94 },
  { name: 'Edhi Foundation Youth', city: 'Lahore', hoursLogged: 9640, events: 29, attendanceRate: 92 },
  { name: 'GreenEarth Alliance', city: 'Karachi', hoursLogged: 7420, events: 24, attendanceRate: 91 },
];

export const DEMO_SKILL_DISTRIBUTION = [
  { label: 'Education & STEM', sharePercent: 42, hours: 16149 },
  { label: 'Software & Digital', sharePercent: 28, hours: 10766 },
  { label: 'Healthcare & Relief', sharePercent: 18, hours: 6921 },
  { label: 'Environment & Green', sharePercent: 12, hours: 4614 },
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function serializeCsvRows(headers = [], rows = []) {
  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
}

function getTimeframeMultiplier(timeframe = '3M') {
  return ANALYTICS_TIMEFRAMES.find((t) => t.id === timeframe)?.multiplier ?? 0.65;
}

/**
 * Normalizes NGO stats from GET /api/v1/ngo/dashboard/stats and event list
 * into dashboard KPIs, turnout breakdown, and trend bars.
 */
export function buildNgoAnalyticsViewModel({
  stats = null,
  events = [],
  timeframe = '3M',
} = {}) {
  const hasLiveStats = Boolean(stats && (stats.events || stats.volunteers || stats.hours));
  const rawStats = hasLiveStats ? stats : DEMO_NGO_STATS;

  const eventsObj = rawStats.events || {};
  const volObj = rawStats.volunteers || {};
  const hoursObj = rawStats.hours || {};

  const totalEvents = Number(eventsObj.total || 0);
  const publishedEvents = Number(eventsObj.published || 0);
  const completedEvents = Number(eventsObj.completed || 0);

  const totalRsvps = Number(volObj.totalRsvps || 0);
  const acceptedVolunteers = Number(volObj.accepted || 0);
  const attendedVolunteers = Number(volObj.attended || 0);

  const totalHoursDelivered = Number(hoursObj.totalDelivered || 0);
  const recordsPendingApproval = Number(hoursObj.recordsPendingApproval || 0);
  const recordsApproved = Number(hoursObj.recordsApproved || 0);

  const attendanceRatePercent =
    acceptedVolunteers > 0
      ? Math.min(100, Math.round((attendedVolunteers / acceptedVolunteers) * 100))
      : 0;

  const totalHoursRecords = recordsApproved + recordsPendingApproval;
  const approvalRatePercent =
    totalHoursRecords > 0
      ? Math.round((recordsApproved / totalHoursRecords) * 100)
      : 100;

  const sourceEvents =
    Array.isArray(events) && events.length > 0 ? events : DEMO_NGO_EVENT_BREAKDOWN;

  const eventBreakdown = sourceEvents.slice(0, 8).map((ev, idx) => {
    const filled = Math.max(0, Number(ev.currentVolunteers) || 0);
    const maxCap = Math.max(1, Number(ev.maxVolunteers) || 1);
    const hoursPerVol = Number(ev.hoursAwarded) || 3;
    const fillPercent = Math.min(100, Math.round((filled / maxCap) * 100));
    return {
      _id: String(ev._id || `evt-${idx}`),
      title: ev.title || 'Community Event',
      city: ev.location?.city || ev.city || 'Islamabad',
      status: ev.status || 'Published',
      filled,
      maxCap,
      fillPercent,
      estimatedHours: Number((filled * hoursPerVol).toFixed(1)),
    };
  });

  const mult = getTimeframeMultiplier(timeframe);
  const baseMonthly = Math.max(12, Math.round((totalHoursDelivered * mult) / 6));
  const trendBars = [
    { label: 'Wk 1', value: Math.round(baseMonthly * 0.72) },
    { label: 'Wk 2', value: Math.round(baseMonthly * 0.85) },
    { label: 'Wk 3', value: Math.round(baseMonthly * 0.94) },
    { label: 'Wk 4', value: Math.round(baseMonthly * 1.1) },
    { label: 'Wk 5', value: Math.round(baseMonthly * 1.18) },
    { label: 'Current', value: Math.max(baseMonthly, Math.round(baseMonthly * 1.25)) },
  ];

  return {
    isDemoFallback: !hasLiveStats,
    timeframe,
    kpis: {
      totalHoursDelivered: Number(totalHoursDelivered.toFixed(1)),
      totalEvents,
      publishedEvents,
      completedEvents,
      totalRsvps,
      acceptedVolunteers,
      attendedVolunteers,
      attendanceRatePercent,
      recordsPendingApproval,
      recordsApproved,
      approvalRatePercent,
    },
    eventBreakdown,
    trendBars,
  };
}

/**
 * Normalizes University/Platform Admin stats from GET /api/v1/admin/stats
 * into institutional overview KPIs, milestone badges, trend bars, and leaderboards.
 */
export function buildAdminAnalyticsViewModel({
  stats = null,
  pendingApprovalRecordsCount = null,
  timeframe = '3M',
} = {}) {
  const hasLiveStats = Boolean(stats && (stats.students || stats.ngos || stats.events));
  const raw = hasLiveStats ? stats : DEMO_ADMIN_STATS;

  const students = raw.students || {};
  const ngos = raw.ngos || {};
  const events = raw.events || {};
  const badges = students.badgesAwarded || { Bronze: 0, Silver: 0, Gold: 0 };

  const totalRegisteredStudents = Number(students.totalRegistered || 0);
  const totalApprovedHours = Number(students.totalApprovedHours || 0);
  const totalPendingHours = Number(students.totalPendingHours || 0);
  const totalVolunteerHours = Number((totalApprovedHours + totalPendingHours).toFixed(1));

  const bronzeCount = Number(badges.Bronze || 0);
  const silverCount = Number(badges.Silver || 0);
  const goldCount = Number(badges.Gold || 0);
  const totalBadgesAwarded = bronzeCount + silverCount + goldCount;

  const totalNgos = Number(ngos.total || 0);
  const approvedNgos = Number(ngos.approved || 0);
  const pendingNgos = Number(ngos.pendingVerification || 0);

  const totalEvents = Number(events.total || 0);
  const activeEvents = Number(events.active || 0);

  const hoursApprovalPercent =
    totalVolunteerHours > 0
      ? Math.round((totalApprovedHours / totalVolunteerHours) * 100)
      : 100;

  const ngoVerificationPercent =
    totalNgos > 0 ? Math.round((approvedNgos / totalNgos) * 100) : 100;

  const mult = getTimeframeMultiplier(timeframe);
  const baseHoursUnit = Math.max(40, Math.round((totalVolunteerHours * mult) / 6));
  const growthBars = [
    { label: 'M-5', value: Math.round(baseHoursUnit * 0.64) },
    { label: 'M-4', value: Math.round(baseHoursUnit * 0.78) },
    { label: 'M-3', value: Math.round(baseHoursUnit * 0.89) },
    { label: 'M-2', value: Math.round(baseHoursUnit * 0.96) },
    { label: 'M-1', value: Math.round(baseHoursUnit * 1.12) },
    { label: 'Now', value: Math.round(baseHoursUnit * 1.24) },
  ];

  const badgeBreakdown = [
    { name: 'Bronze (50h)', count: bronzeCount, color: 'bg-amber-500' },
    { name: 'Silver (100h)', count: silverCount, color: 'bg-slate-400' },
    { name: 'Gold (200h)', count: goldCount, color: 'bg-yellow-500' },
  ];

  return {
    isDemoFallback: !hasLiveStats,
    scope: raw.scope || 'SYSTEM_WIDE',
    timeframe,
    kpis: {
      totalRegisteredStudents,
      totalApprovedHours,
      totalPendingHours,
      totalVolunteerHours,
      totalBadgesAwarded,
      bronzeCount,
      silverCount,
      goldCount,
      totalNgos,
      approvedNgos,
      pendingNgos,
      totalEvents,
      activeEvents,
      hoursApprovalPercent,
      ngoVerificationPercent,
      pendingApprovalRecordsCount:
        typeof pendingApprovalRecordsCount === 'number'
          ? pendingApprovalRecordsCount
          : Math.max(0, Math.round(totalPendingHours / 3)),
    },
    growthBars,
    badgeBreakdown,
    topNgos: DEMO_TOP_NGOS,
    skillDistribution: DEMO_SKILL_DISTRIBUTION,
  };
}

/**
 * Generates CSV report for NGO Analytics & Event Breakdown.
 */
export function buildNgoAnalyticsCsv(viewModel) {
  const k = viewModel?.kpis || {};
  const headers = ['Section', 'Metric / Event', 'Value / City', 'Details / Rate'];
  const rows = [
    ['Summary KPI', 'Verified Service Hours', k.totalHoursDelivered ?? 0, 'Total logged hours'],
    ['Summary KPI', 'Attended Volunteers', k.attendedVolunteers ?? 0, `${k.acceptedVolunteers ?? 0} accepted`],
    ['Summary KPI', 'Attendance Conversion', `${k.attendanceRatePercent ?? 0}%`, `${k.totalRsvps ?? 0} total RSVPs`],
    ['Summary KPI', 'Completed Events', k.completedEvents ?? 0, `${k.publishedEvents ?? 0} active published`],
    ['Summary KPI', 'University Approval Rate', `${k.approvalRatePercent ?? 100}%`, `${k.recordsPendingApproval ?? 0} pending`],
    ...(viewModel?.eventBreakdown || []).map((ev) => [
      'Event Breakdown',
      ev.title,
      ev.city,
      `${ev.filled}/${ev.maxCap} volunteers (${ev.fillPercent}%) • ~${ev.estimatedHours} hrs`,
    ]),
  ];
  return serializeCsvRows(headers, rows);
}

/**
 * Generates executive CSV report for University & System Admin Overview / Analytics.
 */
export function buildAdminOverviewCsv(viewModel) {
  const k = viewModel?.kpis || {};
  const headers = ['Category', 'Metric', 'Value', 'Notes'];
  const rows = [
    ['Scope', 'Administration Scope', viewModel?.scope || 'SYSTEM_WIDE', `Timeframe: ${viewModel?.timeframe || '3M'}`],
    ['Student Hours', 'Total Approved Hours', k.totalApprovedHours ?? 0, `${k.hoursApprovalPercent ?? 100}% approved ratio`],
    ['Student Hours', 'Pending Verification Hours', k.totalPendingHours ?? 0, `${k.pendingApprovalRecordsCount ?? 0} pending logs est.`],
    ['Students', 'Registered Students', k.totalRegisteredStudents ?? 0, `${k.totalBadgesAwarded ?? 0} badges earned`],
    ['Badges', 'Bronze Milestone (50h)', k.bronzeCount ?? 0, 'Awarded automatically on batch approve'],
    ['Badges', 'Silver Milestone (100h)', k.silverCount ?? 0, 'Awarded automatically on batch approve'],
    ['Badges', 'Gold Milestone (200h)', k.goldCount ?? 0, 'Awarded automatically on batch approve'],
    ['NGOs', 'Approved NGOs', k.approvedNgos ?? 0, `${k.pendingNgos ?? 0} pending verification`],
    ['Events', 'Total Events Hosted', k.totalEvents ?? 0, `${k.activeEvents ?? 0} active published`],
  ];
  return serializeCsvRows(headers, rows);
}
