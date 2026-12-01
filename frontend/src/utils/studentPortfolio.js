/**
 * Pure Utilities for Student Portfolio, Milestone Badges & Transcript UI (VT-FE-19)
 * Matches backend milestone thresholds (Bronze 50h, Silver 100h, Gold 200h),
 * computes SVG circular Verified Hours Ring geometry, and builds transcript previews.
 */

export const MILESTONE_BADGE_DEFINITIONS = [
  {
    name: 'Bronze',
    title: 'Bronze Impact',
    hoursThreshold: 50,
    description: 'Completed 50 hours of verified community volunteering.',
    accent: 'bronze',
  },
  {
    name: 'Silver',
    title: 'Silver Impact',
    hoursThreshold: 100,
    description: 'Completed 100 hours of verified community volunteering.',
    accent: 'silver',
  },
  {
    name: 'Gold',
    title: 'Gold Volunteer',
    hoursThreshold: 200,
    description: 'Completed 200 hours of outstanding community volunteering.',
    accent: 'gold',
  },
];

export const DEMO_VERIFIED_EVENTS = [
  {
    _id: 'hist-1',
    title: 'Code for Good Hackathon',
    organizationName: 'TechBridge NGO',
    category: 'Technical',
    completedAt: '2025-10-12T15:00:00.000Z',
    hoursAwarded: 12.0,
    approvalStatus: 'Approved',
  },
  {
    _id: 'hist-2',
    title: 'Youth STEM Mentorship Drive',
    organizationName: 'EduFuture Foundation',
    category: 'Education',
    completedAt: '2025-09-05T16:30:00.000Z',
    hoursAwarded: 22.0,
    approvalStatus: 'Approved',
  },
  {
    _id: 'hist-3',
    title: 'Margalla Hills Refoliation Drive',
    organizationName: 'GreenEarth Initiative',
    category: 'Environment',
    completedAt: '2025-08-20T13:00:00.000Z',
    hoursAwarded: 10.0,
    approvalStatus: 'Approved',
  },
  {
    _id: 'hist-4',
    title: 'Community Health Screening Camp',
    organizationName: 'Pakistan Red Crescent',
    category: 'Healthcare',
    completedAt: '2025-07-18T14:00:00.000Z',
    hoursAwarded: 8.0,
    approvalStatus: 'Approved',
  },
];

export const DEMO_PORTFOLIO_PROFILE = {
  studentName: 'Ashfaq Haider Khan',
  universityName: 'National University of Sciences & Technology (NUST)',
  registrationNumber: 'NUST-22-SE-042',
  department: 'Software Engineering',
  city: 'Islamabad',
  skillTags: ['Web Development', 'Python', 'Teaching', 'Leadership'],
  totalApprovedHours: 52,
  totalPendingHours: 4,
  eventsCompleted: 14,
  badges: [
    {
      name: 'Bronze',
      hoursThreshold: 50,
      awardedAt: '2025-10-12T15:30:00.000Z',
    },
  ],
};

/**
 * Evaluates Bronze (50h), Silver (100h), and Gold (200h) milestone badge status
 * against approved hours and awarded badges stored on StudentProfile.
 */
export function evaluateMilestoneBadges(approvedHours = 0, awardedBadges = []) {
  const cleanHours = Math.max(0, Number(approvedHours) || 0);
  const awardedMap = new Map();

  for (const b of awardedBadges || []) {
    if (b?.name) {
      awardedMap.set(String(b.name).toLowerCase(), b);
    }
  }

  let foundNextInProgress = false;

  return MILESTONE_BADGE_DEFINITIONS.map((def) => {
    const awardedRecord = awardedMap.get(def.name.toLowerCase());
    const unlocked = Boolean(awardedRecord) || cleanHours >= def.hoursThreshold;
    const progressPercent = Math.min(
      100,
      Math.round((cleanHours / def.hoursThreshold) * 100)
    );
    const hoursRemaining = Math.max(
      0,
      Number((def.hoursThreshold - cleanHours).toFixed(1))
    );

    let state = 'locked';
    if (unlocked) {
      state = 'unlocked';
    } else if (!foundNextInProgress) {
      state = 'in_progress';
      foundNextInProgress = true;
    }

    return {
      ...def,
      unlocked,
      state,
      progressPercent,
      hoursRemaining,
      awardedAt: awardedRecord?.awardedAt || null,
    };
  });
}

/**
 * Computes SVG stroke geometry & milestone targets for the Verified Hours Ring.
 */
export function computeVerifiedHoursRingData(
  approvedHours = 0,
  pendingHours = 0,
  radius = 52
) {
  const cleanApproved = Math.max(0, Number(approvedHours) || 0);
  const cleanPending = Math.max(0, Number(pendingHours) || 0);
  const circumference = Number((2 * Math.PI * radius).toFixed(2));

  const nextMilestone =
    MILESTONE_BADGE_DEFINITIONS.find((def) => cleanApproved < def.hoursThreshold) ||
    MILESTONE_BADGE_DEFINITIONS[MILESTONE_BADGE_DEFINITIONS.length - 1];

  const targetHours = nextMilestone.hoursThreshold;
  const fraction =
    cleanApproved >= 200 ? 1 : Math.max(0, Math.min(1, cleanApproved / targetHours));
  const strokeDashoffset = Number((circumference * (1 - fraction)).toFixed(2));

  return {
    approvedHours: Number(cleanApproved.toFixed(1)),
    pendingHours: Number(cleanPending.toFixed(1)),
    radius,
    circumference,
    strokeDasharray: circumference,
    strokeDashoffset,
    progressPercent: Math.round(fraction * 100),
    nextMilestoneName:
      cleanApproved >= 200 ? 'All Milestones Complete' : `${nextMilestone.name} Milestone`,
    targetHours,
    hoursRemaining: Math.max(0, Number((targetHours - cleanApproved).toFixed(1))),
  };
}

/**
 * Aggregates category hours breakdown from verified events for impact bars.
 */
export function computeCategoryImpactBreakdown(verifiedEvents = [], fallbackTotalHours = 0) {
  const totals = new Map();

  for (const ev of verifiedEvents || []) {
    const cat = ev.category || 'Community';
    const hrs = Math.max(0, Number(ev.hoursAwarded) || 0);
    if (hrs > 0) {
      totals.set(cat, Number(((totals.get(cat) || 0) + hrs).toFixed(1)));
    }
  }

  const entries = Array.from(totals.entries())
    .map(([category, hours]) => ({ category, hours }))
    .sort((a, b) => b.hours - a.hours);

  const sumHours = entries.reduce((acc, item) => acc + item.hours, 0) || fallbackTotalHours || 1;

  return entries.map((item) => ({
    ...item,
    sharePercent: Math.min(100, Math.round((item.hours / sumHours) * 100)),
  }));
}

/**
 * Normalizes student portfolio + verified transcript data from AuthContext + RSVPs,
 * gracefully supplying realistic demo entries when no live DB entries exist.
 */
export function buildStudentPortfolioViewModel({
  user = null,
  profile = null,
  rsvps = null,
} = {}) {
  const hasRealProfile = Boolean(profile && (profile.registrationNumber || profile.universityName));
  const studentName = user?.name || (hasRealProfile ? 'Verified Student' : DEMO_PORTFOLIO_PROFILE.studentName);
  const universityName = profile?.universityName || DEMO_PORTFOLIO_PROFILE.universityName;
  const registrationNumber = profile?.registrationNumber || DEMO_PORTFOLIO_PROFILE.registrationNumber;
  const department = profile?.department || DEMO_PORTFOLIO_PROFILE.department;
  const city = profile?.city || DEMO_PORTFOLIO_PROFILE.city;
  const skillTags =
    Array.isArray(profile?.skillTags) && profile.skillTags.length > 0
      ? profile.skillTags
      : DEMO_PORTFOLIO_PROFILE.skillTags;

  const approvedHours = hasRealProfile
    ? Number(profile.totalApprovedHours || 0)
    : DEMO_PORTFOLIO_PROFILE.totalApprovedHours;
  const pendingHours = hasRealProfile
    ? Number(profile.totalPendingHours || 0)
    : DEMO_PORTFOLIO_PROFILE.totalPendingHours;
  const awardedBadges = hasRealProfile
    ? profile.badges || []
    : DEMO_PORTFOLIO_PROFILE.badges;

  const liveAcceptedEvents = Array.isArray(rsvps)
    ? rsvps
        .filter((r) => r.status === 'Accepted' && r.eventId)
        .map((r, idx) => ({
          _id: r._id || `rsvp-ev-${idx}`,
          title: r.eventId?.title || 'Volunteering Event',
          organizationName:
            r.eventId?.ngoProfileId?.organizationName ||
            r.organizationName ||
            'Verified NGO Partner',
          category: 'Community',
          completedAt: r.eventId?.endDate || r.eventId?.startDate || r.updatedAt || null,
          hoursAwarded: Number(r.eventId?.hoursAwarded) || 3,
          approvalStatus: approvedHours > 0 ? 'Approved' : 'Pending Verification',
        }))
    : null;

  const verifiedEvents =
    liveAcceptedEvents && liveAcceptedEvents.length > 0
      ? liveAcceptedEvents
      : hasRealProfile && approvedHours === 0
      ? []
      : DEMO_VERIFIED_EVENTS;

  const badges = evaluateMilestoneBadges(approvedHours, awardedBadges);
  const ring = computeVerifiedHoursRingData(approvedHours, pendingHours);
  const impactBreakdown = computeCategoryImpactBreakdown(verifiedEvents, approvedHours);

  const initials = String(studentName)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const defaultTrackingId = `VT-2026-${String(user?._id || registrationNumber || '000452')
    .slice(-6)
    .toUpperCase()}`;

  return {
    studentName,
    initials: initials || 'VT',
    universityName,
    registrationNumber,
    department,
    city,
    skillTags,
    approvedHours,
    pendingHours,
    eventsCount: verifiedEvents.length,
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    ring,
    impactBreakdown,
    verifiedEvents,
    defaultTrackingId,
    isDemoFallback: !hasRealProfile,
  };
}

/**
 * Builds the official transcript verification API URL matching backend /api/v1/portfolio/verify/:trackingId
 */
export function buildTranscriptVerificationUrl(trackingId = '') {
  const cleanId = encodeURIComponent(String(trackingId || '').trim());
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173';
  return `${origin}/api/v1/portfolio/verify/${cleanId}`;
}

/**
 * Builds the shareable frontend Public Verification Portal URL (/portfolio/verify/:trackingId)
 */
export function buildPublicTranscriptPortalUrl(trackingId = '') {
  const cleanId = encodeURIComponent(String(trackingId || '').trim());
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173';
  return `${origin}/portfolio/verify/${cleanId}`;
}

/**
 * Triggers a client file download from a Blob without leaking object URLs.
 */
export function saveBlobAsFile(blob, filename = 'VolunTech-Transcript.pdf') {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
