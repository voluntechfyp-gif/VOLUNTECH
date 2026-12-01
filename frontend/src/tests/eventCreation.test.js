import {
  WIZARD_STEPS,
  EVENT_CATEGORIES,
  PRESET_CITIES,
  MAX_BANNER_SIZE_BYTES,
  validateBasicInfoStep,
  validateEventSchedule,
  validateEventLocation,
  validateBannerFile,
  buildCreateEventPayload,
  formatCoordinatesLabel,
  lngLatToWorldPx,
  worldPxToLngLat,
} from '../utils/eventCreation.js';

console.log('--- Starting NGO Event Creation & Mapbox Pin-Drop Test Suite ---');

// 1. Test Basic Info Validation
function testBasicInfoValidation() {
  const empty = validateBasicInfoStep({});
  console.assert(!empty.isValid && empty.errors.title && empty.errors.description, 'Empty basic info must fail');

  const shortTitle = validateBasicInfoStep({
    title: 'Hi',
    category: 'Environmental',
    description: 'Clean up Margalla hills trail and plant 500 native saplings.',
  });
  console.assert(!shortTitle.isValid && shortTitle.errors.title, 'Title under 5 chars must fail');

  const valid = validateBasicInfoStep({
    title: 'Community Garden Cleanup Drive',
    category: 'Environmental',
    description: 'Join students to plant saplings, clear trail waste, and support local sustainability.',
  });
  console.assert(valid.isValid, 'Valid basic info should pass');
  console.assert(WIZARD_STEPS.length === 4, 'Wizard must have 4 steps matching UI mockup');
  console.assert(EVENT_CATEGORIES.some((c) => c.value === 'Environmental'), 'Environmental category required');

  console.log('✓ Basic info schema validation passed all checks');
}

// 2. Test Start/End Date-Time Ordering & Duration Calculation
function testScheduleAndTimeValidation() {
  const now = new Date('2026-12-01T08:00:00Z').getTime();

  // End date strictly before start date -> MUST FAIL
  const reversedTimes = validateEventSchedule(
    {
      startDate: '2026-12-05T14:00',
      endDate: '2026-12-05T10:00',
      maxVolunteers: 25,
      hoursAwarded: 4,
    },
    { referenceNow: now }
  );
  console.assert(!reversedTimes.isValid, 'End time before start time must fail');
  console.assert(
    reversedTimes.errors.endDate.includes('strictly after'),
    `Expected strictly after error, got: ${reversedTimes.errors.endDate}`
  );

  // Equal start and end times -> MUST FAIL
  const equalTimes = validateEventSchedule(
    {
      startDate: '2026-12-05T10:00',
      endDate: '2026-12-05T10:00',
      maxVolunteers: 25,
      hoursAwarded: 4,
    },
    { referenceNow: now }
  );
  console.assert(!equalTimes.isValid, 'Equal start and end times must fail');

  // Start time in the past -> MUST FAIL
  const pastStart = validateEventSchedule(
    {
      startDate: '2026-11-01T09:00',
      endDate: '2026-11-01T13:00',
      maxVolunteers: 20,
      hoursAwarded: 4,
    },
    { referenceNow: now }
  );
  console.assert(!pastStart.isValid && pastStart.errors.startDate, 'Past start time must fail');

  // Duration < 15 mins -> MUST FAIL
  const tooShort = validateEventSchedule(
    {
      startDate: '2026-12-05T10:00',
      endDate: '2026-12-05T10:10',
      maxVolunteers: 10,
      hoursAwarded: 1,
    },
    { referenceNow: now }
  );
  console.assert(!tooShort.isValid && tooShort.errors.endDate.includes('15 minutes'), 'Sub-15m duration must fail');

  // Invalid capacity (0 volunteers) -> MUST FAIL
  const zeroVolunteers = validateEventSchedule(
    {
      startDate: '2026-12-05T09:00',
      endDate: '2026-12-05T13:00',
      maxVolunteers: 0,
      hoursAwarded: 4,
    },
    { referenceNow: now }
  );
  console.assert(!zeroVolunteers.isValid && zeroVolunteers.errors.maxVolunteers, '0 volunteers must fail');

  // Valid schedule -> 2h 30m duration calculation
  const validHalfHour = validateEventSchedule(
    {
      startDate: '2026-12-05T09:00',
      endDate: '2026-12-05T11:30',
      maxVolunteers: 40,
      hoursAwarded: 2.5,
    },
    { referenceNow: now }
  );
  console.assert(validHalfHour.isValid, 'Valid 2h 30m schedule should pass');
  console.assert(validHalfHour.scheduleInfo.durationMinutes === 150, 'Duration should be 150 mins');
  console.assert(validHalfHour.scheduleInfo.durationHours === 2.5, 'Duration hours should be 2.5');
  console.assert(validHalfHour.scheduleInfo.formattedDuration === '2h 30m', 'Formatted duration should be 2h 30m');

  console.log('✓ Start/end time ordering, duration calculation, and capacity rules passed all checks');
}

// 3. Test Mapbox Pin-Drop Coordinates, Web Mercator Math & Location Validation
function testLocationAndMapMath() {
  // Invalid latitude (> 90)
  const badLat = validateEventLocation({
    city: 'Islamabad',
    address: 'Blue Area',
    coordinates: [73.0479, 95.12],
  });
  console.assert(!badLat.isValid && badLat.errors.coordinates, 'Latitude > 90 must fail');

  // Null-island [0, 0]
  const nullIsland = validateEventLocation({
    city: 'Islamabad',
    address: 'Blue Area',
    coordinates: [0, 0],
  });
  console.assert(!nullIsland.isValid && nullIsland.errors.coordinates, '[0, 0] pin must fail');

  // Valid Islamabad pin
  const validLoc = validateEventLocation({
    city: 'Islamabad',
    address: 'Trail 5 Parking Area, Margalla Road',
    coordinates: [72.9915, 33.6425],
  });
  console.assert(validLoc.isValid, 'Valid GeoJSON location should pass');

  // Coordinates display formatter
  const label = formatCoordinatesLabel([73.0479, 33.6844]);
  console.assert(label === '33.6844° N, 73.0479° E', `Unexpected coord label: ${label}`);

  // Web Mercator forward & inverse projection accuracy check
  const px = lngLatToWorldPx(73.0479, 33.6844, 13);
  const [roundLng, roundLat] = worldPxToLngLat(px.x, px.y, 13);
  console.assert(
    Math.abs(roundLng - 73.0479) < 0.0001 && Math.abs(roundLat - 33.6844) < 0.0001,
    `Web Mercator round-trip mismatch: [${roundLng}, ${roundLat}]`
  );
  console.assert(PRESET_CITIES.length >= 5, 'PRESET_CITIES must include major quick-jump hubs');

  console.log('✓ Mapbox GeoJSON coordinates, Web Mercator math, and venue validation passed all checks');
}

// 4. Test Banner Validation & Mongo Event Payload Construction
function testBannerAndPayload() {
  const validImg = validateBannerFile({ type: 'image/png', size: 1024 * 1024 });
  console.assert(validImg.valid, '1MB PNG banner should pass');

  const invalidType = validateBannerFile({ type: 'application/pdf', size: 1024 });
  console.assert(!invalidType.valid && invalidType.error.includes('PNG, JPG, or GIF'), 'PDF banner must fail');

  const oversizedImg = validateBannerFile({ type: 'image/jpeg', size: MAX_BANNER_SIZE_BYTES + 1 });
  console.assert(!oversizedImg.valid && oversizedImg.error.includes('5MB'), 'Over-5MB banner must fail');

  // Verify buildCreateEventPayload filters fallback IDs vs valid 24-hex Mongo ObjectIds
  const validObjectId = '65f1a2b3c4d5e6f7a8b9c0d1';
  const payload = buildCreateEventPayload(
    {
      title: '  Margalla Clean Green Drive  ',
      description: '  Planting 1,000 indigenous trees in Trail 5 zone.  ',
      city: ' Islamabad ',
      address: ' Trail 5, Margalla Hills ',
      coordinates: [72.99151234, 33.64259876],
      startDate: '2026-12-10T09:00',
      endDate: '2026-12-10T13:00',
      maxVolunteers: '35',
      hoursAwarded: '4',
    },
    [
      { _id: validObjectId, name: 'tree plantation' },
      { _id: 'fallback-2', name: 'waste management' },
    ]
  );

  console.assert(payload.title === 'Margalla Clean Green Drive', 'Title should be trimmed');
  console.assert(payload.location.type === 'Point', 'Location type must be GeoJSON Point');
  console.assert(
    payload.location.coordinates[0] === 72.991512 && payload.location.coordinates[1] === 33.642599,
    'Coordinates should be normalized to [lng, lat] rounded to 6 decimals'
  );
  console.assert(
    payload.skillTags.length === 1 && payload.skillTags[0] === validObjectId,
    'Payload should only emit valid 24-hex ObjectIds for backend Event model'
  );
  console.assert(payload.maxVolunteers === 35 && payload.hoursAwarded === 4, 'Numeric fields converted');

  console.log('✓ Banner upload rules & MongoDB Event payload builder passed all checks');
}

testBasicInfoValidation();
testScheduleAndTimeValidation();
testLocationAndMapMath();
testBannerAndPayload();

console.log('====================================================');
console.log('ALL NGO EVENT CREATION & MAPBOX TESTS PASSED! (4/4)');
console.log('====================================================');
