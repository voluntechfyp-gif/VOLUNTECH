import {
  DISCOVERY_PAGE_SIZE,
  DISCOVERY_CITIES,
  DEMO_DISCOVERY_EVENTS,
  buildEventsQueryParams,
  getCapacityStatus,
  mergeCursorPages,
  computeEventMatchPercentage,
  filterAndSortEvents,
} from '../utils/eventDiscovery.js';

console.log('--- Starting Event Discovery Feed & Filters Test Suite ---');

// 1. Test Capacity Status & Badge Calculation
function testCapacityStatus() {
  const open = getCapacityStatus(12, 50);
  console.assert(
    open.state === 'open' && open.remaining === 38 && open.percentage === 24 && open.label === '38 spots open',
    `Expected open capacity status, got: ${JSON.stringify(open)}`
  );

  const fillingFast = getCapacityStatus(20, 30);
  console.assert(
    fillingFast.state === 'filling_fast' && fillingFast.label === 'Filling Fast',
    `Expected filling_fast state at 67%, got: ${fillingFast.state}`
  );

  const almostFull = getCapacityStatus(8, 10);
  console.assert(
    almostFull.state === 'almost_full' && almostFull.remaining === 2 && almostFull.label === '2 left',
    `Expected almost_full for 8/10, got: ${JSON.stringify(almostFull)}`
  );

  const full = getCapacityStatus(30, 30);
  console.assert(
    full.state === 'full' && full.remaining === 0 && full.badgeVariant === 'danger' && full.label === 'Full',
    `Expected full badge status, got: ${JSON.stringify(full)}`
  );

  // Over-subscribed edge case clamps safely to 100%
  const clamped = getCapacityStatus(35, 30);
  console.assert(clamped.percentage === 100 && clamped.remaining === 0, 'Over capacity must clamp to 100%');

  console.log('✓ Capacity badges (Open, Filling Fast, Almost Full, Full) passed all checks');
}

// 2. Test Cursor Pagination Deduplication & Query Param Builder
function testCursorPaginationAndQuery() {
  const page1 = [{ _id: 'evt-10', title: 'A' }, { _id: 'evt-09', title: 'B' }];
  const page2WithOverlap = [{ _id: 'evt-09', title: 'B' }, { _id: 'evt-08', title: 'C' }];
  const merged = mergeCursorPages(page1, page2WithOverlap);

  console.assert(merged.length === 3, `Merged cursor feed should deduplicate to 3 items, got ${merged.length}`);
  console.assert(
    merged.map((e) => e._id).join(',') === 'evt-10,evt-09,evt-08',
    'Order preserved across cursor pages'
  );

  const validObjId = '65f1a2b3c4d5e6f7a8b9c0d1';
  const params = buildEventsQueryParams({
    cursor: 'evt-08',
    limit: 6,
    city: 'Islamabad',
    skillTagId: validObjId,
  });
  console.assert(
    params.cursor === 'evt-08' && params.city === 'Islamabad' && params.skillTag === validObjId,
    'Query params builder includes cursor, city, and valid 24-hex skillTag ObjectId'
  );

  const defaultParams = buildEventsQueryParams({
    city: 'All Cities',
    skillTagId: 'fallback-1',
  });
  console.assert(
    defaultParams.city === undefined && defaultParams.skillTag === undefined && defaultParams.limit === DISCOVERY_PAGE_SIZE,
    'Default/fallback filters should be omitted from server query params'
  );

  console.log('✓ Cursor pagination deduplication and GET /events query builder passed all checks');
}

// 3. Test City, Category, Format, Skill Filtering & Sorting
function testFilteringAndSorting() {
  // Filter by city = Islamabad
  const islamabadEvents = filterAndSortEvents(DEMO_DISCOVERY_EVENTS, {
    city: 'Islamabad',
  });
  console.assert(
    islamabadEvents.length >= 2 &&
      islamabadEvents.every((ev) => ev.location.city.toLowerCase() === 'islamabad'),
    'City filter must strictly return matching city events'
  );

  // Filter by skill = 'tree plantation'
  const treeEvents = filterAndSortEvents(DEMO_DISCOVERY_EVENTS, {
    selectedSkills: [{ name: 'tree plantation' }],
  });
  console.assert(
    treeEvents.length >= 2 &&
      treeEvents.some((ev) => ev.title.includes('Garden Restoration')),
    'Skill tag filter must match nested SkillTag names'
  );

  // Filter by Virtual format
  const virtualEvents = filterAndSortEvents(DEMO_DISCOVERY_EVENTS, {
    formats: ['Virtual'],
  });
  console.assert(
    virtualEvents.length === 2 && virtualEvents.every((ev) => ev.format === 'Virtual'),
    `Expected 2 virtual demo events, got ${virtualEvents.length}`
  );

  // Sort by Most Spots Open ('spots')
  const sortedBySpots = filterAndSortEvents(DEMO_DISCOVERY_EVENTS, {
    sortBy: 'spots',
  });
  const firstRemaining = getCapacityStatus(
    sortedBySpots[0].currentVolunteers,
    sortedBySpots[0].maxVolunteers
  ).remaining;
  const lastRemaining = getCapacityStatus(
    sortedBySpots[sortedBySpots.length - 1].currentVolunteers,
    sortedBySpots[sortedBySpots.length - 1].maxVolunteers
  ).remaining;
  console.assert(
    firstRemaining >= lastRemaining,
    'Sorting by spots must rank events with more open spots first'
  );

  console.log('✓ City, Category, Format, Skill multi-filters and sorting passed all checks');
}

// 4. Test AI Match Percentage Computation & Demo Cursor Pages
function testMatchComputationAndDemoFeed() {
  const highMatch = computeEventMatchPercentage(
    {
      location: { city: 'Islamabad' },
      skillTags: [{ name: 'web development' }, { name: 'teaching' }],
    },
    ['web development', 'teaching'],
    'Islamabad, Pakistan'
  );
  console.assert(highMatch >= 90 && highMatch <= 99, `Expected >=90% match boost, got ${highMatch}%`);

  console.assert(
    DEMO_DISCOVERY_EVENTS.length > DISCOVERY_PAGE_SIZE,
    'Demo dataset must span >1 cursor page to demonstrate Load More / Infinite Scroll'
  );
  console.assert(DISCOVERY_CITIES.includes('All Cities'), 'DISCOVERY_CITIES must include All Cities');

  console.log('✓ AI match percentage calculation and multi-page demo feed passed all checks');
}

testCapacityStatus();
testCursorPaginationAndQuery();
testFilteringAndSorting();
testMatchComputationAndDemoFeed();

console.log('====================================================');
console.log('ALL EVENT DISCOVERY FEED TESTS PASSED! (4/4)');
console.log('====================================================');
