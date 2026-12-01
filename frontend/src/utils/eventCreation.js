/**
 * Pure validation, schedule calculation, GeoJSON coordinate conversion, and payload
 * helpers for NGO Event Creation Wizard (VT-FE-09).
 */

export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 3000;
export const MAX_ADDRESS_LENGTH = 300;
export const MAX_CITY_LENGTH = 100;
export const MIN_VOLUNTEERS = 1;
export const MAX_VOLUNTEERS_LIMIT = 5000;
export const MAX_BANNER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_BANNER_TYPES = ['image/png', 'image/jpeg', 'image/gif'];

export const WIZARD_STEPS = [
  { id: 1, key: 'basic', label: 'Basic Info', nextLabel: 'Next: Logistics' },
  { id: 2, key: 'logistics', label: 'Logistics', nextLabel: 'Next: Location' },
  { id: 3, key: 'location', label: 'Location', nextLabel: 'Next: Review' },
  { id: 4, key: 'review', label: 'Review', nextLabel: 'Publish Event' },
];

export const EVENT_CATEGORIES = [
  {
    value: 'Environmental',
    label: 'Environmental',
    suggestedTags: ['tree plantation', 'waste management', 'wildlife conservation'],
    aiSuggestion:
      'Adding "Environmental" tag increases visibility among student groups by 34% in your area.',
  },
  {
    value: 'Technical',
    label: 'Technical',
    suggestedTags: ['web development', 'python', 'digital marketing'],
    aiSuggestion:
      'Tagging "Technical" and "Web Development" connects you with 450+ Computer Science volunteers.',
  },
  {
    value: 'Education',
    label: 'Education',
    suggestedTags: ['teaching', 'stem mentorship', 'curriculum design'],
    aiSuggestion:
      'Adding "Education" and "Teaching" boosts applications from weekend student mentors by 29%.',
  },
  {
    value: 'Healthcare',
    label: 'Healthcare',
    suggestedTags: ['first aid', 'blood donation management', 'patient care'],
    aiSuggestion:
      'Healthcare drives with "First Aid" tagged see 41% higher completion rates from medical cohorts.',
  },
  {
    value: 'Humanitarian',
    label: 'Humanitarian',
    suggestedTags: ['food distribution', 'disaster response'],
    aiSuggestion:
      'Adding "Humanitarian" prioritizes your drive in urgent community feed alerts.',
  },
  {
    value: 'Management',
    label: 'Management',
    suggestedTags: ['event coordination', 'graphic design'],
    aiSuggestion:
      'Events tagged with "Event Coordination" attract experienced student society leads.',
  },
];

export const PRESET_CITIES = [
  {
    name: 'Islamabad',
    country: 'Pakistan',
    lng: 73.0479,
    lat: 33.6844,
    defaultAddress: 'Jinnah Avenue, Blue Area, Islamabad',
  },
  {
    name: 'Lahore',
    country: 'Pakistan',
    lng: 74.3587,
    lat: 31.5204,
    defaultAddress: 'Gulberg III, Ferozepur Road, Lahore',
  },
  {
    name: 'Karachi',
    country: 'Pakistan',
    lng: 67.0011,
    lat: 24.8607,
    defaultAddress: 'Clifton Block 4, Shahrah-e-Firdousi, Karachi',
  },
  {
    name: 'Rawalpindi',
    country: 'Pakistan',
    lng: 73.0169,
    lat: 33.5651,
    defaultAddress: 'Murree Road, Satellite Town, Rawalpindi',
  },
  {
    name: 'Peshawar',
    country: 'Pakistan',
    lng: 71.5249,
    lat: 34.0151,
    defaultAddress: 'University Road, Peshawar',
  },
  {
    name: 'London',
    country: 'UK',
    lng: -0.1276,
    lat: 51.5072,
    defaultAddress: 'Bloomsbury Square, London, UK',
  },
];

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * Validates banner image upload (PNG, JPG, GIF up to 5MB)
 */
export function validateBannerFile(file) {
  if (!file) return { valid: true, error: null };

  if (!ALLOWED_BANNER_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Invalid image format. Please upload a PNG, JPG, or GIF file.',
    };
  }

  if (file.size > MAX_BANNER_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Banner image exceeds the 5MB size limit.',
    };
  }

  return { valid: true, error: null };
}

/**
 * Validates Step 1: Basic Info
 */
export function validateBasicInfoStep({ title = '', description = '', category = '' } = {}) {
  const errors = {};
  const trimmedTitle = String(title).trim();
  const trimmedDesc = String(description).trim();

  if (!trimmedTitle) {
    errors.title = 'Event title is required';
  } else if (trimmedTitle.length < 5) {
    errors.title = 'Event title should be at least 5 characters';
  } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Title cannot exceed ${MAX_TITLE_LENGTH} characters`;
  }

  if (!category) {
    errors.category = 'Please select an event category';
  }

  if (!trimmedDesc) {
    errors.description = 'Event description is required';
  } else if (trimmedDesc.length < 20) {
    errors.description = 'Please provide at least 20 characters describing volunteer roles';
  } else if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates Step 2: Logistics & Start/End Date-Time Rules
 */
export function validateEventSchedule(
  { startDate, endDate, maxVolunteers, hoursAwarded } = {},
  { referenceNow = Date.now(), allowPastStart = false } = {}
) {
  const errors = {};
  let startMs = null;
  let endMs = null;

  if (!startDate) {
    errors.startDate = 'Start date and time are required';
  } else {
    startMs = new Date(startDate).getTime();
    if (Number.isNaN(startMs)) {
      errors.startDate = 'Invalid start date format';
    } else if (!allowPastStart && startMs < referenceNow - 5 * 60 * 1000) {
      errors.startDate = 'Start date and time cannot be in the past';
    }
  }

  if (!endDate) {
    errors.endDate = 'End date and time are required';
  } else {
    endMs = new Date(endDate).getTime();
    if (Number.isNaN(endMs)) {
      errors.endDate = 'Invalid end date format';
    }
  }

  let durationMinutes = 0;
  let durationHours = 0;
  let formattedDuration = '—';

  if (startMs && endMs && !Number.isNaN(startMs) && !Number.isNaN(endMs)) {
    if (endMs <= startMs) {
      errors.endDate = 'End date & time must be strictly after start date & time';
    } else {
      durationMinutes = Math.round((endMs - startMs) / (1000 * 60));
      durationHours = Number((durationMinutes / 60).toFixed(1));

      if (durationMinutes < 15) {
        errors.endDate = 'Event duration must be at least 15 minutes';
      } else if (durationMinutes > 30 * 24 * 60) {
        errors.endDate = 'Single event duration cannot exceed 30 days';
      }

      const wholeHrs = Math.floor(durationMinutes / 60);
      const remMins = durationMinutes % 60;
      if (wholeHrs > 0 && remMins > 0) {
        formattedDuration = `${wholeHrs}h ${remMins}m`;
      } else if (wholeHrs > 0) {
        formattedDuration = `${wholeHrs} hr${wholeHrs === 1 ? '' : 's'}`;
      } else {
        formattedDuration = `${remMins} mins`;
      }
    }
  }

  // Max volunteers validation
  const capacity = Number(maxVolunteers);
  if (
    maxVolunteers === '' ||
    maxVolunteers === null ||
    maxVolunteers === undefined ||
    Number.isNaN(capacity) ||
    !Number.isInteger(capacity) ||
    capacity < MIN_VOLUNTEERS
  ) {
    errors.maxVolunteers = 'Must allow at least 1 volunteer';
  } else if (capacity > MAX_VOLUNTEERS_LIMIT) {
    errors.maxVolunteers = `Capacity cannot exceed ${MAX_VOLUNTEERS_LIMIT} volunteers per event`;
  }

  // Hours awarded validation
  const hours = Number(hoursAwarded);
  if (
    hoursAwarded === '' ||
    hoursAwarded === null ||
    hoursAwarded === undefined ||
    Number.isNaN(hours) ||
    hours < 0
  ) {
    errors.hoursAwarded = 'Awarded hours cannot be negative';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    scheduleInfo: {
      durationMinutes,
      durationHours,
      formattedDuration,
    },
  };
}

/**
 * Validates Step 3: Mapbox Location Pin-Drop & GeoJSON Coordinates
 */
export function validateEventLocation({ coordinates, address = '', city = '' } = {}) {
  const errors = {};

  const trimmedCity = String(city).trim();
  const trimmedAddress = String(address).trim();

  if (!trimmedCity) {
    errors.city = 'City is required';
  } else if (trimmedCity.length > MAX_CITY_LENGTH) {
    errors.city = `City cannot exceed ${MAX_CITY_LENGTH} characters`;
  }

  if (!trimmedAddress) {
    errors.address = 'Venue street address or landmark is required';
  } else if (trimmedAddress.length > MAX_ADDRESS_LENGTH) {
    errors.address = `Address cannot exceed ${MAX_ADDRESS_LENGTH} characters`;
  }

  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    errors.coordinates = 'Please drop a pin on the map to set event coordinates';
  } else {
    const [lng, lat] = coordinates.map(Number);
    const validLng = Number.isFinite(lng) && lng >= -180 && lng <= 180;
    const validLat = Number.isFinite(lat) && lat >= -90 && lat <= 90;

    if (!validLng || !validLat) {
      errors.coordinates = 'Coordinates must be valid [longitude, latitude] values';
    } else if (lng === 0 && lat === 0) {
      errors.coordinates = 'Please click on the map to pin an active event location';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Builds clean backend payload matching POST /api/v1/events schema
 */
export function buildCreateEventPayload(formData = {}, selectedSkills = []) {
  const [rawLng, rawLat] = formData.coordinates || [0, 0];
  const lng = Number(Number(rawLng).toFixed(6));
  const lat = Number(Number(rawLat).toFixed(6));

  // Backend Event model expects Mongo ObjectIds for skillTags
  const validSkillIds = (selectedSkills || [])
    .map((s) => (typeof s === 'string' ? s : s?._id || s?.id))
    .filter((id) => id && OBJECT_ID_REGEX.test(String(id)));

  return {
    title: String(formData.title || '').trim(),
    description: String(formData.description || '').trim(),
    skillTags: Array.from(new Set(validSkillIds)),
    location: {
      type: 'Point',
      coordinates: [lng, lat],
      address: String(formData.address || '').trim(),
      city: String(formData.city || '').trim(),
    },
    startDate: new Date(formData.startDate).toISOString(),
    endDate: new Date(formData.endDate).toISOString(),
    maxVolunteers: Number(formData.maxVolunteers),
    hoursAwarded: Number(formData.hoursAwarded || 0),
  };
}

/**
 * Formats coordinates nicely for UI display (e.g. "33.6844° N, 73.0479° E")
 */
export function formatCoordinatesLabel(coordinates = []) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return 'No pin placed';
  const [lng, lat] = coordinates.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return 'Invalid coordinates';

  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

/**
 * Web Mercator projection helpers: converts [lng, lat] <-> global pixel space at zoom z
 */
export function lngLatToWorldPx(lng, lat, zoom = 13) {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const worldSize = 256 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * worldSize;
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldSize;
  return { x, y };
}

export function worldPxToLngLat(x, y, zoom = 13) {
  const worldSize = 256 * Math.pow(2, zoom);
  const lng = (x / worldSize) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / worldSize;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [
    Number(Math.max(-180, Math.min(180, lng)).toFixed(6)),
    Number(Math.max(-85.0511, Math.min(85.0511, lat)).toFixed(6)),
  ];
}

/**
 * Converts local bounding-box click offset (0..100%) around a center [lng, lat]
 * into GeoJSON [lng, lat] coordinates for interactive fallback pin-drop map.
 */
export function offsetPercentToCoordinates(centerCoords, xPercent, yPercent, zoom = 12) {
  const [centerLng, centerLat] = centerCoords;
  // Approximate visible span in degrees based on zoom level
  const spanDeg = 0.08 * Math.pow(2, 12 - zoom);
  const deltaX = (xPercent - 50) / 100;
  const deltaY = (50 - yPercent) / 100;

  const newLng = Math.max(-180, Math.min(180, centerLng + deltaX * spanDeg * 1.4));
  const newLat = Math.max(-85, Math.min(85, centerLat + deltaY * spanDeg));

  return [Number(newLng.toFixed(6)), Number(newLat.toFixed(6))];
}

/**
 * Converts GeoJSON [lng, lat] relative to viewport center into (x%, y%) percentages
 */
export function coordinatesToOffsetPercent(pinCoords, centerCoords, zoom = 12) {
  const [pinLng, pinLat] = pinCoords;
  const [centerLng, centerLat] = centerCoords;
  const spanDeg = 0.08 * Math.pow(2, 12 - zoom);

  const xPercent = 50 + ((pinLng - centerLng) / (spanDeg * 1.4)) * 100;
  const yPercent = 50 - ((pinLat - centerLat) / spanDeg) * 100;

  return {
    xPercent: Math.max(4, Math.min(96, xPercent)),
    yPercent: Math.max(6, Math.min(94, yPercent)),
  };
}
