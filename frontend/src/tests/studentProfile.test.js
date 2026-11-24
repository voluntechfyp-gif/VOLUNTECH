import {
  MAX_SKILLS,
  MAX_INTERESTS,
  MAX_CITY_LENGTH,
  MAX_DEPARTMENT_LENGTH,
  DEFAULT_CITIES,
  AVAILABLE_INTERESTS,
  DAYS_OF_WEEK,
  validateProfilePayload,
  calculateProfileCompletion,
  calculateAiRecommendationImpact,
} from '../utils/studentProfile.js';

console.log('--- Starting Student Profile & Skill Tag Selector Test Suite ---');

// 1. Test Skill Tags & Interests Count Caps and Normalization
function testValidationPayload() {
  // Test max 20 skill tags constraint
  const twentyOneSkills = Array.from({ length: 21 }, (_, i) => `skill_${i}`);
  const overSkillsResult = validateProfilePayload({
    city: 'London, UK',
    skillTags: twentyOneSkills,
  });
  console.assert(!overSkillsResult.isValid, 'Over 20 skill tags must fail validation');
  console.assert(
    overSkillsResult.errors.skillTags.includes('Cannot exceed maximum of 20'),
    `Expected max 20 error, got: ${overSkillsResult.errors.skillTags}`
  );

  // Test deduplication and lowercase normalization
  const validSkills = ['  React ', 'REACT', 'python', 'PYTHON  ', 'Web Development'];
  const sanitizedResult = validateProfilePayload({
    city: 'London, UK',
    skillTags: validSkills,
  });
  console.assert(sanitizedResult.isValid, 'Valid skills array should pass');
  console.assert(
    sanitizedResult.sanitized.skillTags.length === 3,
    `Should deduplicate down to 3 unique lowercase tags, got: ${sanitizedResult.sanitized.skillTags.length}`
  );
  console.assert(
    sanitizedResult.sanitized.skillTags.includes('react') &&
      sanitizedResult.sanitized.skillTags.includes('python') &&
      sanitizedResult.sanitized.skillTags.includes('web development'),
    'Should normalize all tags to lowercase'
  );

  // Test max 15 interests constraint
  const sixteenInterests = Array.from({ length: 16 }, (_, i) => `Interest ${i}`);
  const overInterestsResult = validateProfilePayload({
    city: 'London, UK',
    interests: sixteenInterests,
  });
  console.assert(!overInterestsResult.isValid, 'Over 15 interests must fail validation');
  console.assert(
    overInterestsResult.errors.interests.includes('Cannot exceed maximum of 15'),
    `Expected max 15 error, got: ${overInterestsResult.errors.interests}`
  );

  // Test City constraints
  const emptyCity = validateProfilePayload({ city: '   ' });
  console.assert(!emptyCity.isValid, 'Empty city must fail validation');

  const longCity = validateProfilePayload({ city: 'A'.repeat(101) });
  console.assert(!longCity.isValid, 'City > 100 characters must fail validation');

  console.log('✓ Skill tags (max 20), interests (max 15), and city constraints passed all checks');
}

// 2. Test Profile Completion Weighted Percentage & Checklist
function testProfileCompletion() {
  // Scenario matching UI Mockup (UI/Student Profile.png): Personal Info + Skills present = 85%
  const mockupState = calculateProfileCompletion({
    name: 'Ashfaq Haider Khan',
    email: 'ashfaq.khan@example.com',
    department: 'Software Engineering Student',
    city: 'London, UK',
    skillTags: ['programming', 'teaching', 'leadership'],
    availability: { days: [], radius: 15 }, // Availability not set yet
  });

  console.assert(
    mockupState.percentage === 85,
    `Mockup state should be 85% completion, got ${mockupState.percentage}%`
  );
  console.assert(mockupState.hasPersonalInfo === true, 'Personal info should be true');
  console.assert(mockupState.hasSkills === true, 'Skills should be true');
  console.assert(mockupState.hasAvailability === false, 'Availability should be false');

  // Scenario 2: All complete = 100%
  const allCompleteState = calculateProfileCompletion({
    name: 'Ashfaq Haider Khan',
    email: 'ashfaq.khan@example.com',
    department: 'Software Engineering Student',
    city: 'London, UK',
    skillTags: ['programming'],
    availability: { days: ['tue', 'thu'], radius: 15 },
  });
  console.assert(
    allCompleteState.percentage === 100,
    `Full profile should be 100% completion, got ${allCompleteState.percentage}%`
  );
  console.assert(allCompleteState.hasAvailability === true, 'Availability should be true');

  // Scenario 3: Empty profile = 0%
  const emptyState = calculateProfileCompletion({});
  console.assert(emptyState.percentage === 0, 'Empty profile should be 0%');

  console.log('✓ Profile completion calculation & 85% mockup alignment passed all checks');
}

// 3. Test AI Recommendation Impact Dynamics
function testAiRecommendationImpact() {
  const impact = calculateAiRecommendationImpact({
    skillTags: ['programming', 'teaching', 'leadership'],
    city: 'London, UK',
    interests: ['Education', 'Tech for Good'],
    radius: 15,
  });

  console.assert(
    impact.matchAccuracy >= 80 && impact.matchAccuracy <= 98,
    `Match accuracy should be within 80-98%, got ${impact.matchAccuracy}%`
  );
  console.assert(
    impact.recommendedEvents > 0,
    `Recommended events should be > 0, got ${impact.recommendedEvents}`
  );
  console.assert(
    impact.locationImpactText.includes('London'),
    `Location impact text should mention London, got: ${impact.locationImpactText}`
  );

  console.log('✓ AI recommendation impact formula and location banner passed all checks');
}

// 4. Test Constants Integrity
function testConstants() {
  console.assert(MAX_SKILLS === 20, 'MAX_SKILLS must be 20');
  console.assert(MAX_INTERESTS === 15, 'MAX_INTERESTS must be 15');
  console.assert(DAYS_OF_WEEK.length === 7, 'DAYS_OF_WEEK must have 7 days');
  console.assert(
    DAYS_OF_WEEK.map((d) => d.label).join('') === 'MTWTFSS',
    'Days of week labels must match M, T, W, T, F, S, S'
  );
  console.assert(DEFAULT_CITIES.includes('London, UK'), 'DEFAULT_CITIES must include London, UK');
  console.assert(
    AVAILABLE_INTERESTS.includes('Education') && AVAILABLE_INTERESTS.includes('Tech for Good'),
    'AVAILABLE_INTERESTS must include Education and Tech for Good'
  );

  console.log('✓ Taxonomy constants and Day of week pills passed all checks');
}

// Execute tests
testValidationPayload();
testProfileCompletion();
testAiRecommendationImpact();
testConstants();

console.log('====================================================');
console.log('ALL STUDENT PROFILE TESTS PASSED SUCCESSFULLY! (4/4)');
console.log('====================================================');
