/**
 * Pure utility functions and constants for Student Profile management.
 * Validates payloads, computes profile completion percentage, and simulates AI matching metrics.
 */

export const MAX_SKILLS = 20;
export const MAX_INTERESTS = 15;
export const MAX_CITY_LENGTH = 100;
export const MAX_DEPARTMENT_LENGTH = 100;

export const DEFAULT_CITIES = [
  'London, UK',
  'Islamabad, Pakistan',
  'Lahore, Pakistan',
  'Karachi, Pakistan',
  'Rawalpindi, Pakistan',
  'Peshawar, Pakistan',
  'Faisalabad, Pakistan',
  'Manchester, UK',
  'New York, USA',
  'San Francisco, USA',
];

export const AVAILABLE_INTERESTS = [
  'Education',
  'Tech for Good',
  'Environment',
  'Community',
  'Healthcare',
  'Disaster Relief',
  'Youth Empowerment',
  'Animal Welfare',
];

export const DAYS_OF_WEEK = [
  { id: 'mon', label: 'M', name: 'Monday' },
  { id: 'tue', label: 'T', name: 'Tuesday' },
  { id: 'wed', label: 'W', name: 'Wednesday' },
  { id: 'thu', label: 'T', name: 'Thursday' },
  { id: 'fri', label: 'F', name: 'Friday' },
  { id: 'sat', label: 'S', name: 'Saturday' },
  { id: 'sun', label: 'S', name: 'Sunday' },
];

/**
 * Validates and sanitizes payload for PATCH /api/v1/students/profile
 */
export function validateProfilePayload(data = {}) {
  const errors = {};
  const sanitized = {};

  // Department
  if (data.department !== undefined) {
    const trimmedDept = String(data.department).trim();
    if (trimmedDept.length > MAX_DEPARTMENT_LENGTH) {
      errors.department = `Department cannot exceed ${MAX_DEPARTMENT_LENGTH} characters`;
    } else {
      sanitized.department = trimmedDept;
    }
  }

  // City
  if (data.city !== undefined) {
    const trimmedCity = String(data.city).trim();
    if (!trimmedCity) {
      errors.city = 'City is required';
    } else if (trimmedCity.length > MAX_CITY_LENGTH) {
      errors.city = `City cannot exceed ${MAX_CITY_LENGTH} characters`;
    } else {
      sanitized.city = trimmedCity;
    }
  }

  // SkillTags (array of strings, lowercase, trimmed, deduplicated, max 20)
  if (data.skillTags !== undefined) {
    if (!Array.isArray(data.skillTags)) {
      errors.skillTags = 'Skill tags must be an array';
    } else {
      const normalized = Array.from(
        new Set(
          data.skillTags
            .map((t) => String(t).trim().toLowerCase())
            .filter((t) => t.length > 0)
        )
      );

      if (normalized.length > MAX_SKILLS) {
        errors.skillTags = `Cannot exceed maximum of ${MAX_SKILLS} skill tags`;
      } else {
        sanitized.skillTags = normalized;
      }
    }
  }

  // Interests (array of strings, trimmed, deduplicated, max 15)
  if (data.interests !== undefined) {
    if (!Array.isArray(data.interests)) {
      errors.interests = 'Interests must be an array';
    } else {
      const normalized = Array.from(
        new Set(
          data.interests
            .map((i) => String(i).trim())
            .filter((i) => i.length > 0)
        )
      );

      if (normalized.length > MAX_INTERESTS) {
        errors.interests = `Cannot exceed maximum of ${MAX_INTERESTS} interests`;
      } else {
        sanitized.interests = normalized;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

/**
 * Calculates profile completion percentage and checklist items
 */
export function calculateProfileCompletion({
  name,
  email,
  department,
  city,
  skillTags = [],
  availability = {},
} = {}) {
  const hasPersonalInfo = Boolean(
    name && email && city && city.trim().length > 0 && department && department.trim().length > 0
  );

  const hasSkills = Boolean(Array.isArray(skillTags) && skillTags.length > 0);

  const preferredDays = availability?.days || [];
  const hasAvailability = Boolean(Array.isArray(preferredDays) && preferredDays.length > 0);

  // Weighted scoring matching UI mockup (85% when personal info and skills are present, 100% when all complete)
  let percentage = 0;
  if (hasPersonalInfo) percentage += 50;
  if (hasSkills) percentage += 35;
  if (hasAvailability) percentage += 15;

  return {
    percentage: Math.min(percentage, 100),
    hasPersonalInfo,
    hasSkills,
    hasAvailability,
    checklist: [
      { id: 'personal', label: 'Personal Info', completed: hasPersonalInfo },
      { id: 'skills', label: 'Skills Added', completed: hasSkills },
      { id: 'availability', label: 'Availability Set', completed: hasAvailability },
    ],
  };
}

/**
 * Calculates dynamic AI recommendation impact metrics
 */
export function calculateAiRecommendationImpact({
  skillTags = [],
  city = 'London',
  interests = [],
  radius = 15,
} = {}) {
  const skillsCount = Array.isArray(skillTags) ? skillTags.length : 0;
  const interestsCount = Array.isArray(interests) ? interests.length : 0;

  // Base match accuracy starts at 75% and scales up to 98% based on skills and interests
  const bonus = Math.min(skillsCount * 4 + interestsCount * 2, 23);
  const matchAccuracy = Math.min(75 + bonus, 98);

  // Recommended events count scales with radius and skills
  const cityClean = city.split(',')[0].trim();
  const radiusMultiplier = Math.max(radius / 15, 0.5);
  const recommendedEvents = Math.max(12, Math.round((20 + skillsCount * 3 + interestsCount * 2) * radiusMultiplier));

  // Location impact prompt
  const locationImpactText = `Updating your city to '${cityClean || 'London'}' will surface ${recommendedEvents + 11} new tech-education initiatives in your area.`;

  return {
    matchAccuracy,
    recommendedEvents,
    locationImpactText,
    lastSyncedText: '2m ago',
  };
}
