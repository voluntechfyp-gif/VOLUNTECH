import {
  computeEventMatchPercentage,
  getCapacityStatus,
  inferEventCategory,
  DEMO_DISCOVERY_EVENTS,
} from './eventDiscovery.js';

/**
 * Pure Utilities for Student Home AI Smart Discovery Feed (VT-FE-17)
 * Reuses capacity & match calculation helpers from eventDiscovery.js,
 * extracts matched skill chips against the student's profile, and
 * normalizes backend GET /api/v1/recommendations payloads for dashboard cards.
 */

export const DISCOVERY_FEED_FILTERS = [
  { id: 'all', label: 'Top Matches' },
  { id: 'skills', label: 'Matched Skills' },
  { id: 'city', label: 'My City' },
];

export const DEMO_STUDENT_PROFILE_SIGNALS = {
  city: 'Islamabad',
  skillTags: ['teaching', 'python', 'tree plantation', 'first aid'],
  interests: ['Education', 'Environment', 'Technical'],
};

function normalizeTokenText(value = '') {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s+#.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTokens(text = '') {
  return normalizeTokenText(text)
    .split(' ')
    .filter((token) => token.length >= 3);
}

/**
 * Determines whether a single event skill tag matches the student's skills or interests.
 */
export function isSkillMatchedToProfile(
  skillLabel = '',
  studentSkills = [],
  studentInterests = []
) {
  const cleanLabel = normalizeTokenText(skillLabel);
  if (!cleanLabel) return false;

  const profileTerms = [...(studentSkills || []), ...(studentInterests || [])]
    .map(normalizeTokenText)
    .filter(Boolean);

  if (profileTerms.length === 0) return false;

  const labelTokens = getTokens(cleanLabel);

  return profileTerms.some((term) => {
    if (term === cleanLabel || cleanLabel.includes(term) || term.includes(cleanLabel)) {
      return true;
    }
    const termTokens = getTokens(term);
    return termTokens.some((tok) => tok.length >= 4 && labelTokens.includes(tok));
  });
}

/**
 * Builds ordered skill chip descriptors (`matched: true` sorted first) for an event card.
 */
export function extractSkillChipMatchData(
  eventSkillTags = [],
  studentSkills = [],
  studentInterests = [],
  maxChips = 4
) {
  const seen = new Set();
  const chips = [];

  for (const tag of eventSkillTags || []) {
    const rawName = typeof tag === 'object' && tag !== null ? tag.name : tag;
    const label = String(rawName || '').trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);

    const matched = isSkillMatchedToProfile(label, studentSkills, studentInterests);
    chips.push({
      id: (typeof tag === 'object' && tag?._id) || `chip-${key}`,
      label: label.replace(/\b\w/g, (ch) => ch.toUpperCase()),
      rawName: label,
      category: (typeof tag === 'object' && tag?.category) || null,
      matched,
    });
  }

  chips.sort((a, b) => Number(b.matched) - Number(a.matched));

  const matchedCount = chips.filter((c) => c.matched).length;
  return {
    chips: chips.slice(0, maxChips),
    totalChips: chips.length,
    matchedCount,
  };
}

/**
 * Computes gamified Volunteer Achievement Tier & Platinum progress based on approved hours.
 */
export function computeVolunteerTier(approvedHours = 0) {
  const hours = Math.max(0, Number(approvedHours) || 0);

  if (hours >= 150) {
    return {
      title: 'Platinum Volunteer',
      level: 'Level 5 Champion',
      nextThreshold: 150,
      progressPercent: 100,
    };
  }
  if (hours >= 100) {
    return {
      title: 'Gold Volunteer',
      level: 'Level 4 Achiever',
      nextThreshold: 150,
      progressPercent: Math.min(100, Math.round((hours / 150) * 100)),
    };
  }
  if (hours >= 50) {
    return {
      title: 'Silver Volunteer',
      level: 'Level 3 Contributor',
      nextThreshold: 100,
      progressPercent: Math.min(100, Math.round((hours / 100) * 100)),
    };
  }
  if (hours >= 10) {
    return {
      title: 'Bronze Volunteer',
      level: 'Level 2 Rising Star',
      nextThreshold: 50,
      progressPercent: Math.min(100, Math.round((hours / 50) * 100)),
    };
  }
  return {
    title: 'Starter Volunteer',
    level: 'Level 1 Explorer',
    nextThreshold: 10,
    progressPercent: Math.min(100, Math.round((hours / 10) * 100)),
  };
}

/**
 * Normalizes a recommended event from API or demo catalog into a render-ready card object.
 */
export function normalizeRecommendationCard(event = {}, studentProfile = null) {
  const studentSkills = studentProfile?.skillTags || [];
  const studentInterests = studentProfile?.interests || [];
  const studentCity = studentProfile?.city || '';

  const category = inferEventCategory(event);
  const matchPercent = computeEventMatchPercentage(event, studentSkills, studentCity);
  const { chips, matchedCount, totalChips } = extractSkillChipMatchData(
    event.skillTags,
    studentSkills,
    studentInterests
  );
  const capacity = getCapacityStatus(event.currentVolunteers, event.maxVolunteers);

  const eventCity = String(event?.location?.city || '').trim();
  const isCityMatched =
    typeof event.isCityMatched === 'boolean'
      ? event.isCityMatched
      : Boolean(
          studentCity &&
            eventCity &&
            eventCity.toLowerCase() === studentCity.toLowerCase().trim()
        );

  const orgName =
    event.ngoProfileId?.organizationName ||
    event.organizationName ||
    'Verified NGO Partner';

  const orgInitials = orgName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  const matchTier =
    matchPercent >= 90 ? 'top' : matchPercent >= 80 ? 'strong' : 'good';

  const matchReasons = Array.isArray(event.matchReasons) && event.matchReasons.length > 0
    ? event.matchReasons
    : [
        ...(matchedCount > 0 ? ['Matched skills and volunteer interests'] : []),
        ...(isCityMatched && eventCity ? [`Located in your city (${eventCity})`] : []),
      ];

  return {
    _id: String(event._id || event.id),
    title: event.title || 'Community Volunteering Opportunity',
    description: event.description || '',
    category,
    format: event.format || 'Physical',
    orgName,
    orgInitials: orgInitials || 'VT',
    city: eventCity || 'Islamabad',
    address: event?.location?.address || eventCity || 'Flexible Venue',
    startDate: event.startDate || null,
    endDate: event.endDate || null,
    hoursAwarded: Number(event.hoursAwarded) || 3,
    matchPercent,
    matchTier,
    isCityMatched,
    isTrendingFallback: Boolean(event.isTrendingFallback),
    matchReasons,
    skillChips: chips,
    matchedSkillCount: matchedCount,
    totalSkillCount: totalChips,
    capacity,
  };
}

/**
 * Generates personalized demo recommendations when offline / logged in without live DB events.
 */
export function buildFallbackRecommendations(studentProfile = null, limit = 6) {
  const effectiveProfile =
    studentProfile &&
    ((studentProfile.skillTags && studentProfile.skillTags.length > 0) ||
      studentProfile.city)
      ? studentProfile
      : DEMO_STUDENT_PROFILE_SIGNALS;

  return DEMO_DISCOVERY_EVENTS.slice(0, limit)
    .map((ev) => normalizeRecommendationCard(ev, effectiveProfile))
    .sort((a, b) => b.matchPercent - a.matchPercent);
}

/**
 * Summarizes active AI recommendation drivers and average/top confidence score.
 */
export function buildWhyRecommendedSummary(
  studentProfile = null,
  cards = [],
  meta = null
) {
  const effectiveProfile =
    studentProfile &&
    ((studentProfile.skillTags && studentProfile.skillTags.length > 0) ||
      (studentProfile.interests && studentProfile.interests.length > 0) ||
      studentProfile.city)
      ? studentProfile
      : DEMO_STUDENT_PROFILE_SIGNALS;

  const drivers = [
    ...(effectiveProfile.skillTags || []).slice(0, 3),
    ...(effectiveProfile.interests || []).slice(0, 2),
    ...(effectiveProfile.city ? [effectiveProfile.city] : []),
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  const uniqueDrivers = [];
  const seen = new Set();
  for (const d of drivers) {
    const k = d.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      uniqueDrivers.push(d.replace(/\b\w/g, (ch) => ch.toUpperCase()));
    }
  }

  const topScores = cards
    .slice(0, 3)
    .map((c) => Number(c.matchPercent) || 0)
    .filter((n) => n > 0);

  const confidencePercent =
    topScores.length > 0
      ? Math.round(topScores.reduce((sum, n) => sum + n, 0) / topScores.length)
      : 92;

  return {
    drivers: uniqueDrivers.slice(0, 5),
    confidencePercent: Math.min(99, Math.max(70, confidencePercent)),
    strategy: meta?.strategy || 'ai_personalized',
  };
}

/**
 * Filters normalized discovery cards by feed chip selection.
 */
export function filterRecommendedFeed(cards = [], filterId = 'all') {
  if (filterId === 'skills') {
    return cards.filter((c) => c.matchedSkillCount > 0);
  }
  if (filterId === 'city') {
    return cards.filter((c) => c.isCityMatched);
  }
  return cards;
}
