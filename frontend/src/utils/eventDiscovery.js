/**
 * Pure utility functions, capacity badge calculators, cursor pagination helpers,
 * and client filter/sort algorithms for Student Event Discovery (VT-FE-10).
 */

export const DISCOVERY_PAGE_SIZE = 6;

export const DISCOVERY_CITIES = [
  'All Cities',
  'Islamabad',
  'Lahore',
  'Karachi',
  'Rawalpindi',
  'Peshawar',
  'London',
];

export const DISCOVERY_CATEGORIES = [
  { id: 'Education', label: 'Education', matchTagCategory: 'Education' },
  { id: 'Environmental', label: 'Environment', matchTagCategory: 'Environment' },
  { id: 'Healthcare', label: 'Healthcare', matchTagCategory: 'Healthcare' },
  { id: 'Technical', label: 'Technical', matchTagCategory: 'Technical' },
  { id: 'Humanitarian', label: 'Humanitarian', matchTagCategory: 'Humanitarian' },
  { id: 'Management', label: 'Management', matchTagCategory: 'Management' },
];

export const DISCOVERY_FORMATS = ['Physical', 'Virtual', 'Hybrid'];

export const SORT_OPTIONS = [
  { value: 'relevant', label: 'Most Relevant' },
  { value: 'newest', label: 'Newest First' },
  { value: 'soonest', label: 'Upcoming Soonest' },
  { value: 'spots', label: 'Most Spots Open' },
];

export const TRENDING_SEARCHES = [
  { label: 'Coding Mentorship', query: 'coding', isNew: true },
  { label: 'Climate & Clean Green', query: 'tree', isNew: false },
  { label: 'First Aid Relief', query: 'first aid', isNew: false },
];

/**
 * Builds clean query params for GET /api/v1/events
 */
export function buildEventsQueryParams({
  cursor = null,
  limit = DISCOVERY_PAGE_SIZE,
  city = 'All Cities',
  skillTagId = null,
  status = 'Published',
} = {}) {
  const params = { limit, status };
  if (cursor) params.cursor = cursor;
  if (city && city !== 'All Cities') params.city = city;
  if (skillTagId && /^[0-9a-fA-F]{24}$/.test(String(skillTagId))) {
    params.skillTag = skillTagId;
  }
  return params;
}

/**
 * Computes capacity percentage, remaining spots, and color/badge state for an event.
 */
export function getCapacityStatus(currentVolunteers = 0, maxVolunteers = 1) {
  const total = Math.max(1, Number(maxVolunteers) || 1);
  const filled = Math.max(0, Math.min(total, Number(currentVolunteers) || 0));
  const remaining = Math.max(0, total - filled);
  const percentage = Math.min(100, Math.round((filled / total) * 100));

  if (remaining === 0 || percentage >= 100) {
    return {
      filled,
      total,
      remaining: 0,
      percentage: 100,
      state: 'full',
      label: 'Full',
      badgeVariant: 'danger',
      barColorClass: 'bg-rose-500',
    };
  }

  if (percentage >= 85 || remaining <= 3) {
    return {
      filled,
      total,
      remaining,
      percentage,
      state: 'almost_full',
      label: `${remaining} left`,
      badgeVariant: 'warning',
      barColorClass: 'bg-amber-500',
    };
  }

  if (percentage >= 60) {
    return {
      filled,
      total,
      remaining,
      percentage,
      state: 'filling_fast',
      label: 'Filling Fast',
      badgeVariant: 'purple',
      barColorClass: 'bg-brand-600',
    };
  }

  return {
    filled,
    total,
    remaining,
    percentage,
    state: 'open',
    label: `${remaining} spots open`,
    badgeVariant: 'success',
    barColorClass: 'bg-brand-600',
  };
}

/**
 * Merges incoming cursor page into existing events list without duplicating IDs.
 */
export function mergeCursorPages(existingEvents = [], incomingEvents = []) {
  const seen = new Set(existingEvents.map((ev) => String(ev._id || ev.id)));
  const merged = [...existingEvents];

  for (const ev of incomingEvents) {
    const id = String(ev._id || ev.id);
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(ev);
    }
  }

  return merged;
}

/**
 * Calculates or extracts a display AI match percentage (0-99%) for a feed card.
 */
export function computeEventMatchPercentage(event, studentSkills = [], studentCity = '') {
  if (typeof event?.recommendationScore === 'number' && event.recommendationScore > 0) {
    // Convert cosine + city boost (0..1.25) into intuitive 65%..99% badge
    const scaled = Math.round(68 + Math.min(event.recommendationScore, 1) * 30);
    return Math.min(99, Math.max(65, scaled));
  }
  if (typeof event?.matchPercent === 'number') {
    return event.matchPercent;
  }

  const normalizedStudentSkills = new Set(
    (studentSkills || []).map((s) => String(s).toLowerCase().trim())
  );
  const eventSkillNames = (event?.skillTags || []).map((t) =>
    typeof t === 'object' ? String(t.name || '').toLowerCase() : String(t).toLowerCase()
  );

  let overlapCount = 0;
  for (const name of eventSkillNames) {
    if (normalizedStudentSkills.has(name)) overlapCount++;
  }

  const cityMatch =
    studentCity &&
    event?.location?.city &&
    event.location.city.toLowerCase().includes(studentCity.split(',')[0].toLowerCase().trim());

  const base = 74;
  const skillBoost = Math.min(overlapCount * 9, 18);
  const cityBoost = cityMatch ? 6 : 0;

  return Math.min(99, base + skillBoost + cityBoost);
}

/**
 * Infers normalized category label from event object / populated skillTags.
 */
export function inferEventCategory(event) {
  if (event?.category) return event.category;
  const firstTag = (event?.skillTags || []).find((t) => typeof t === 'object' && t?.category);
  if (firstTag?.category) {
    return firstTag.category === 'Environment' ? 'Environmental' : firstTag.category;
  }
  const titleLower = String(event?.title || '').toLowerCase();
  if (titleLower.includes('tree') || titleLower.includes('garden') || titleLower.includes('clean')) {
    return 'Environmental';
  }
  if (titleLower.includes('aid') || titleLower.includes('medical') || titleLower.includes('blood')) {
    return 'Healthcare';
  }
  if (titleLower.includes('coding') || titleLower.includes('tech') || titleLower.includes('digital')) {
    return 'Technical';
  }
  if (titleLower.includes('teach') || titleLower.includes('mentor') || titleLower.includes('stem')) {
    return 'Education';
  }
  return 'Humanitarian';
}

/**
 * Filters and sorts discovered events consistently across live API pages & demo fallback data.
 */
export function filterAndSortEvents(
  events = [],
  {
    searchQuery = '',
    city = 'All Cities',
    categories = [],
    formats = [],
    selectedSkills = [],
    sortBy = 'relevant',
    studentSkills = [],
    studentCity = '',
  } = {}
) {
  const q = String(searchQuery).trim().toLowerCase();
  const normalizedCity = city && city !== 'All Cities' ? city.toLowerCase().trim() : '';
  const selectedCats = new Set((categories || []).map((c) => c.toLowerCase()));
  const selectedFormats = new Set((formats || []).map((f) => f.toLowerCase()));
  const reqSkills = (selectedSkills || []).map((s) =>
    String(typeof s === 'object' ? s.name : s).toLowerCase().trim()
  );

  const filtered = events.filter((ev) => {
    // 1. Keyword search across title, description, NGO name, city, and skill tag names
    if (q) {
      const ngoName = ev.ngoProfileId?.organizationName || ev.organizationName || '';
      const evCity = ev.location?.city || '';
      const evSkills = (ev.skillTags || [])
        .map((t) => (typeof t === 'object' ? t.name : t))
        .join(' ');
      const haystack = `${ev.title} ${ev.description} ${ngoName} ${evCity} ${evSkills}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    // 2. City filter
    if (normalizedCity) {
      const evCity = String(ev.location?.city || '').toLowerCase();
      if (!evCity.includes(normalizedCity)) return false;
    }

    // 3. Category checkboxes filter
    if (selectedCats.size > 0) {
      const cat = inferEventCategory(ev).toLowerCase();
      const altCat = cat === 'environmental' ? 'environment' : cat;
      if (!selectedCats.has(cat) && !selectedCats.has(altCat)) return false;
    }

    // 4. Format pill filter
    if (selectedFormats.size > 0) {
      const evFormat = String(ev.format || 'Physical').toLowerCase();
      if (!selectedFormats.has(evFormat)) return false;
    }

    // 5. Required Skills tags filter
    if (reqSkills.length > 0) {
      const evSkillNames = (ev.skillTags || []).map((t) =>
        String(typeof t === 'object' ? t.name : t).toLowerCase()
      );
      const hasAnySkill = reqSkills.some((rs) =>
        evSkillNames.some((es) => es.includes(rs))
      );
      if (!hasAnySkill) return false;
    }

    return true;
  });

  // Sort results
  const enriched = filtered.map((ev) => ({
    ...ev,
    _computedMatch: computeEventMatchPercentage(ev, studentSkills, studentCity),
  }));

  enriched.sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.createdAt || b.startDate).getTime() - new Date(a.createdAt || a.startDate).getTime();
    }
    if (sortBy === 'soonest') {
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    }
    if (sortBy === 'spots') {
      const remA = getCapacityStatus(a.currentVolunteers, a.maxVolunteers).remaining;
      const remB = getCapacityStatus(b.currentVolunteers, b.maxVolunteers).remaining;
      return remB - remA;
    }
    // 'relevant'
    return b._computedMatch - a._computedMatch;
  });

  return enriched;
}

/**
 * Fallback curated dataset matching backend seed shapes when DB is empty/offline,
 * supporting cursor simulation so infinite scroll and filters work out of the box.
 */
export const DEMO_DISCOVERY_EVENTS = [
  {
    _id: 'demo-evt-10',
    title: 'Virtual Tech Mentor for High School Coders',
    description:
      'Mentor under-resourced high school students remotely in HTML, CSS, JavaScript, and Web Design fundamentals over flexible evening sessions.',
    category: 'Education',
    format: 'Virtual',
    ngoProfileId: { organizationName: 'Global Ed Initiative', city: 'Islamabad' },
    skillTags: [
      { _id: 'skill-web', name: 'web development', category: 'Technical' },
      { _id: 'skill-teach', name: 'teaching', category: 'Education' },
    ],
    location: {
      type: 'Point',
      coordinates: [73.0479, 33.6844],
      address: 'Virtual (Anywhere)',
      city: 'Islamabad',
    },
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 3 * 3600 * 1000).toISOString(),
    maxVolunteers: 10,
    currentVolunteers: 8,
    hoursAwarded: 4.0,
    matchPercent: 98,
    accentTheme: 'blue',
  },
  {
    _id: 'demo-evt-09',
    title: 'Weekend Community Garden Restoration & Sapling Drive',
    description:
      'Join us to plant 1,000 indigenous saplings in Margalla foothills to combat urban heat islands. Gardening tools and refreshments provided on site.',
    category: 'Environmental',
    format: 'Physical',
    ngoProfileId: { organizationName: 'Edhi Foundation Pakistan', city: 'Islamabad' },
    skillTags: [
      { _id: 'skill-tree', name: 'tree plantation', category: 'Environment' },
      { _id: 'skill-waste', name: 'waste management', category: 'Environment' },
    ],
    location: {
      type: 'Point',
      coordinates: [72.9915, 33.6425],
      address: 'Trail 5 Parking Area, Margalla Hills',
      city: 'Islamabad',
    },
    startDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000).toISOString(),
    maxVolunteers: 50,
    currentVolunteers: 12,
    hoursAwarded: 4.0,
    matchPercent: 94,
    accentTheme: 'emerald',
  },
  {
    _id: 'demo-evt-08',
    title: 'Lahore Digital Literacy & Python Coding Camp',
    description:
      'Teach basic computer literacy, internet safety, and Python programming concepts to orphaned high school youth at Al-Khidmat Center.',
    category: 'Technical',
    format: 'Hybrid',
    ngoProfileId: { organizationName: 'Al-Khidmat Foundation', city: 'Lahore' },
    skillTags: [
      { _id: 'skill-python', name: 'python', category: 'Technical' },
      { _id: 'skill-stem', name: 'stem mentorship', category: 'Education' },
    ],
    location: {
      type: 'Point',
      coordinates: [74.3587, 31.5204],
      address: 'Gulberg III, Ferozepur Road',
      city: 'Lahore',
    },
    startDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000 + 5 * 3600 * 1000).toISOString(),
    maxVolunteers: 20,
    currentVolunteers: 17,
    hoursAwarded: 5.0,
    matchPercent: 92,
    accentTheme: 'indigo',
  },
  {
    _id: 'demo-evt-07',
    title: 'Community Emergency First Aid & CPR Training Camp',
    description:
      'Intensive practical workshop equipping university volunteers with certified disaster triage, emergency wound care, and life-saving CPR response.',
    category: 'Healthcare',
    format: 'Physical',
    ngoProfileId: { organizationName: 'Pakistan Red Crescent', city: 'Rawalpindi' },
    skillTags: [
      { _id: 'skill-aid', name: 'first aid', category: 'Healthcare' },
      { _id: 'skill-patient', name: 'patient care', category: 'Healthcare' },
    ],
    location: {
      type: 'Point',
      coordinates: [73.0479, 33.5651],
      address: 'Murree Road, Satellite Town',
      city: 'Rawalpindi',
    },
    startDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 6 * 3600 * 1000).toISOString(),
    maxVolunteers: 30,
    currentVolunteers: 30,
    hoursAwarded: 6.0,
    matchPercent: 89,
    accentTheme: 'rose',
  },
  {
    _id: 'demo-evt-06',
    title: 'Clifton Coastal Recycling & Beach Cleanup Campaign',
    description:
      'Organize plastic waste sorting zones and awareness outreach along Clifton Sea View in partnership with student coastal sustainability chapters.',
    category: 'Environmental',
    format: 'Physical',
    ngoProfileId: { organizationName: 'GreenEarth Alliance', city: 'Karachi' },
    skillTags: [
      { _id: 'skill-waste', name: 'waste management', category: 'Environment' },
      { _id: 'skill-coord', name: 'event coordination', category: 'Management' },
    ],
    location: {
      type: 'Point',
      coordinates: [67.0011, 24.8607],
      address: 'Clifton Block 4 Promenade',
      city: 'Karachi',
    },
    startDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000 + 4 * 3600 * 1000).toISOString(),
    maxVolunteers: 60,
    currentVolunteers: 28,
    hoursAwarded: 4.0,
    matchPercent: 87,
    accentTheme: 'teal',
  },
  {
    _id: 'demo-evt-05',
    title: 'Youth Civic Design & Graphic Storytelling Workshop',
    description:
      'Support non-profit advocacy teams remotely by crafting impactful digital campaign posters and infographic toolkits for rural school drives.',
    category: 'Technical',
    format: 'Virtual',
    ngoProfileId: { organizationName: 'The Citizens Foundation', city: 'Karachi' },
    skillTags: [
      { _id: 'skill-graphic', name: 'graphic design', category: 'Technical' },
      { _id: 'skill-mktg', name: 'digital marketing', category: 'Technical' },
    ],
    location: {
      type: 'Point',
      coordinates: [67.0645, 24.8282],
      address: 'Virtual Studio Workspace',
      city: 'Karachi',
    },
    startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 3600 * 1000).toISOString(),
    maxVolunteers: 25,
    currentVolunteers: 11,
    hoursAwarded: 3.0,
    matchPercent: 85,
    accentTheme: 'purple',
  },
  {
    _id: 'demo-evt-04',
    title: 'Weekend Food Ration Packing & Logistics Dispatch',
    description:
      'Pack and coordinate nutrition ration kits for 300+ low-income families across peri-urban communities with verified inventory logs.',
    category: 'Humanitarian',
    format: 'Physical',
    ngoProfileId: { organizationName: 'Saylani Welfare Trust', city: 'Lahore' },
    skillTags: [
      { _id: 'skill-food', name: 'food distribution', category: 'Humanitarian' },
      { _id: 'skill-coord', name: 'event coordination', category: 'Management' },
    ],
    location: {
      type: 'Point',
      coordinates: [74.3164, 31.5497],
      address: 'Johar Town Hub, Block G',
      city: 'Lahore',
    },
    startDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000 + 4.5 * 3600 * 1000).toISOString(),
    maxVolunteers: 45,
    currentVolunteers: 38,
    hoursAwarded: 4.5,
    matchPercent: 83,
    accentTheme: 'amber',
  },
  {
    _id: 'demo-evt-03',
    title: 'University Campus Blood Donation Drive Operations',
    description:
      'Manage donor check-in desks, hydration booths, and emergency coordinator logistics alongside hospital hematology specialists.',
    category: 'Healthcare',
    format: 'Physical',
    ngoProfileId: { organizationName: 'Shaukat Khanum Outreach', city: 'Peshawar' },
    skillTags: [
      { _id: 'skill-blood', name: 'blood donation management', category: 'Healthcare' },
      { _id: 'skill-aid', name: 'first aid', category: 'Healthcare' },
    ],
    location: {
      type: 'Point',
      coordinates: [71.5249, 34.0151],
      address: 'University Road Health Center',
      city: 'Peshawar',
    },
    startDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000 + 6 * 3600 * 1000).toISOString(),
    maxVolunteers: 40,
    currentVolunteers: 19,
    hoursAwarded: 6.0,
    matchPercent: 81,
    accentTheme: 'rose',
  },
  {
    _id: 'demo-evt-02',
    title: 'STEM Robotics & Curriculum Co-Design Fellowship',
    description:
      'Collaborate with school educators to design hands-on STEM experiment guides and robotics starter modules for middle schoolers.',
    category: 'Education',
    format: 'Hybrid',
    ngoProfileId: { organizationName: 'NUST Community Network', city: 'Islamabad' },
    skillTags: [
      { _id: 'skill-curr', name: 'curriculum design', category: 'Education' },
      { _id: 'skill-stem', name: 'stem mentorship', category: 'Education' },
    ],
    location: {
      type: 'Point',
      coordinates: [72.9901, 33.6416],
      address: 'H-12 Innovation Hub, Islamabad',
      city: 'Islamabad',
    },
    startDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000 + 5 * 3600 * 1000).toISOString(),
    maxVolunteers: 18,
    currentVolunteers: 9,
    hoursAwarded: 5.0,
    matchPercent: 91,
    accentTheme: 'blue',
  },
  {
    _id: 'demo-evt-01',
    title: 'Bloomsbury Community Urban Conservation Initiative',
    description:
      'Help maintain urban biodiversity corridors, wildflower beds, and community tool libraries across central London neighborhoods.',
    category: 'Environmental',
    format: 'Physical',
    ngoProfileId: { organizationName: 'London Green Trust', city: 'London' },
    skillTags: [
      { _id: 'skill-wild', name: 'wildlife conservation', category: 'Environment' },
      { _id: 'skill-tree', name: 'tree plantation', category: 'Environment' },
    ],
    location: {
      type: 'Point',
      coordinates: [-0.1276, 51.5072],
      address: 'Bloomsbury Square Gardens',
      city: 'London',
    },
    startDate: new Date(Date.now() + 13 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 13 * 24 * 60 * 60 * 1000 + 3.5 * 3600 * 1000).toISOString(),
    maxVolunteers: 30,
    currentVolunteers: 14,
    hoursAwarded: 3.5,
    matchPercent: 86,
    accentTheme: 'emerald',
  },
];
