import assert from 'node:assert/strict';
import {
  isSkillMatchedToProfile,
  extractSkillChipMatchData,
  computeVolunteerTier,
  normalizeRecommendationCard,
  buildFallbackRecommendations,
  buildWhyRecommendedSummary,
  filterRecommendedFeed,
} from '../utils/aiDiscovery.js';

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

console.log('\nVT-FE-17 AI Smart Discovery Feed UI Tests\n');

test('isSkillMatchedToProfile supports exact and multi-word token matches', () => {
  assert.equal(isSkillMatchedToProfile('teaching', ['Teaching', 'Python'], []), true);
  assert.equal(isSkillMatchedToProfile('Python Coding', ['python'], []), true);
  assert.equal(isSkillMatchedToProfile('Tree Plantation', ['Python'], ['Environment']), false);
  assert.equal(isSkillMatchedToProfile('Environment Cleanup', [], ['environment']), true);
  assert.equal(isSkillMatchedToProfile('Medical Triage', ['Python', 'Teaching'], []), false);
});

test('extractSkillChipMatchData prioritizes matched skill chips first and deduplicates', () => {
  const result = extractSkillChipMatchData(
    [
      { _id: '1', name: 'public speaking', category: 'Education' },
      { _id: '2', name: 'python', category: 'Technical' },
      { _id: '3', name: 'Teaching', category: 'Education' },
      { _id: '4', name: 'teaching', category: 'Education' },
    ],
    ['Python', 'Teaching'],
    []
  );

  assert.equal(result.matchedCount, 2);
  assert.equal(result.totalChips, 3);
  assert.equal(result.chips[0].matched, true);
  assert.equal(result.chips[1].matched, true);
  assert.equal(result.chips[2].matched, false);
  assert.equal(result.chips[2].label, 'Public Speaking');
});

test('computeVolunteerTier maps approved hours into accurate achievement levels', () => {
  assert.equal(computeVolunteerTier(4).title, 'Starter Volunteer');
  assert.equal(computeVolunteerTier(18).title, 'Bronze Volunteer');
  assert.equal(computeVolunteerTier(65).title, 'Silver Volunteer');
  assert.equal(computeVolunteerTier(128).title, 'Gold Volunteer');
  assert.equal(computeVolunteerTier(160).title, 'Platinum Volunteer');
});

test('normalizeRecommendationCard transforms backend recommendation response into card viewmodel', () => {
  const backendEvent = {
    _id: 'evt-ai-1',
    title: 'Islamabad Python & Web Workshop',
    location: { city: 'Islamabad', address: 'NUST Sector H-12' },
    ngoProfileId: { organizationName: 'Code For Pakistan' },
    skillTags: [
      { _id: 's1', name: 'Python', category: 'Technical' },
      { _id: 's2', name: 'Event Coordination', category: 'Management' },
    ],
    recommendationScore: 0.94,
    isCityMatched: true,
    matchReasons: ['Matched skills and volunteer interests', 'Located in your city (Islamabad)'],
    currentVolunteers: 12,
    maxVolunteers: 30,
    hoursAwarded: 4,
  };

  const card = normalizeRecommendationCard(backendEvent, {
    city: 'Islamabad',
    skillTags: ['Python'],
    interests: ['Technical'],
  });

  assert.equal(card._id, 'evt-ai-1');
  assert.equal(card.matchPercent, 96);
  assert.equal(card.matchTier, 'top');
  assert.equal(card.isCityMatched, true);
  assert.equal(card.orgInitials, 'CF');
  assert.equal(card.matchedSkillCount, 1);
  assert.equal(card.skillChips[0].label, 'Python');
  assert.equal(card.skillChips[0].matched, true);
  assert.equal(card.capacity.filled, 12);
});

test('buildFallbackRecommendations ranks demo events cleanly and respects city/skill personalization', () => {
  const cards = buildFallbackRecommendations(
    {
      city: 'Lahore',
      skillTags: ['Python', 'STEM Mentorship'],
      interests: ['Technical'],
    },
    6
  );

  assert.ok(cards.length > 0);
  for (let i = 1; i < cards.length; i += 1) {
    assert.ok(cards[i - 1].matchPercent >= cards[i].matchPercent);
  }
  assert.ok(cards.some((c) => c.isCityMatched));
  assert.ok(cards.some((c) => c.matchedSkillCount > 0));
});

test('buildWhyRecommendedSummary and filterRecommendedFeed produce clean banner and tab subsets', () => {
  const cards = buildFallbackRecommendations(
    {
      city: 'Islamabad',
      skillTags: ['Teaching', 'Tree Plantation'],
      interests: ['Education'],
    },
    6
  );

  const summary = buildWhyRecommendedSummary(
    {
      city: 'Islamabad',
      skillTags: ['Teaching', 'Tree Plantation'],
      interests: ['Education'],
    },
    cards
  );

  assert.ok(summary.drivers.includes('Teaching'));
  assert.ok(summary.drivers.includes('Islamabad'));
  assert.ok(summary.confidencePercent >= 70 && summary.confidencePercent <= 99);

  const cityOnly = filterRecommendedFeed(cards, 'city');
  assert.ok(cityOnly.length > 0 && cityOnly.every((c) => c.isCityMatched));

  const skillsOnly = filterRecommendedFeed(cards, 'skills');
  assert.ok(skillsOnly.length > 0 && skillsOnly.every((c) => c.matchedSkillCount > 0));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
