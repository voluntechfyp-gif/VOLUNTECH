const Event = require('../models/Event');
const NGOProfile = require('../models/NGOProfile');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const { logAction } = require('../services/auditLogger');
const { broadcastEventCancellation } = require('../services/reminderService');

/**
 * Middleware: Require the NGO's profile to be Approved before creating/editing events.
 */
const requireApprovedNGO = asyncHandler(async (req, res, next) => {
  const ngoProfile = await NGOProfile.findOne({ userId: req.user.id });
  if (!ngoProfile) {
    throw new AppError('NGO profile not found', 404, 'NOT_FOUND');
  }
  if (ngoProfile.verificationStatus !== 'Approved') {
    throw new AppError(
      'Your NGO must be approved before you can manage events',
      403,
      'NGO_NOT_APPROVED'
    );
  }
  req.ngoProfile = ngoProfile;
  next();
});

/**
 * @route   POST /api/v1/events
 * @desc    Create a new event (NGO only, must be Approved)
 */
const createEvent = asyncHandler(async (req, res) => {
  const {
    title, description, skillTags, location,
    startDate, endDate, maxVolunteers, hoursAwarded,
  } = req.body;

  const event = await Event.create({
    title,
    description,
    ngoId: req.user.id,
    ngoProfileId: req.ngoProfile._id,
    skillTags: skillTags || [],
    location,
    startDate,
    endDate,
    maxVolunteers,
    hoursAwarded: hoursAwarded || 0,
  });

  await logAction(
    {
      userId: req.user.id,
      action: 'EVENT_CREATED',
      collection: 'Event',
      documentId: event._id,
      after: { title, maxVolunteers },
    },
    req
  );

  return sendSuccess(res, event, 'Event created', 201);
});

/**
 * @route   GET /api/v1/events
 * @desc    List published events with cursor pagination, filters & geo-search
 * @access  Public
 *
 * Query params:
 *   cursor    – the _id of the last item from the previous page
 *   limit     – page size (default 20, max 100)
 *   city      – filter by city
 *   skillTag  – filter by skillTag ObjectId
 *   lng, lat, radius – geo-search (radius in km, default 50)
 *   status    – filter by status (default Published)
 */
const getEvents = asyncHandler(async (req, res) => {
  const {
    cursor, limit: rawLimit, city, skillTag,
    lng, lat, radius, status,
  } = req.query;

  const limit = Math.min(parseInt(rawLimit, 10) || 20, 100);

  const filter = { status: status || 'Published' };

  // Cursor-based pagination: fetch items older than the cursor id
  if (cursor) {
    filter._id = { $lt: cursor };
  }

  if (city) filter['location.city'] = city;
  if (skillTag) filter.skillTags = skillTag;

  // Geo-search with $nearSphere
  if (lng && lat) {
    const radiusKm = parseFloat(radius) || 50;
    filter['location'] = {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        $maxDistance: radiusKm * 1000, // metres
      },
    };
  }

  const events = await Event.find(filter)
    .sort({ _id: -1 }) // newest first; _id encodes creation time
    .limit(limit + 1)   // fetch one extra to know if there is a next page
    .populate('skillTags', 'name category')
    .populate('ngoProfileId', 'organizationName city');

  const hasNextPage = events.length > limit;
  if (hasNextPage) events.pop(); // remove the extra

  const nextCursor = hasNextPage ? events[events.length - 1]._id : null;

  return sendSuccess(res, {
    events,
    pagination: {
      limit,
      hasNextPage,
      nextCursor,
    },
  }, 'Events retrieved');
});

/**
 * @route   GET /api/v1/events/:id
 * @desc    Get a single event by ID
 */
const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('skillTags', 'name category')
    .populate('ngoProfileId', 'organizationName city contactEmail');

  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  return sendSuccess(res, event, 'Event retrieved');
});

/**
 * @route   PATCH /api/v1/events/:id
 * @desc    Update an event (owner NGO only)
 */
const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');

  // Only the owning NGO can update
  if (event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not the owner of this event', 403, 'FORBIDDEN');
  }

  const allowedFields = [
    'title', 'description', 'skillTags', 'location',
    'startDate', 'endDate', 'maxVolunteers', 'status', 'hoursAwarded',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  const before = event.toObject();

  const updated = await Event.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  await logAction(
    {
      userId: req.user.id,
      action: 'EVENT_UPDATED',
      collection: 'Event',
      documentId: updated._id,
      before,
      after: updates,
    },
    req
  );

  return sendSuccess(res, updated, 'Event updated');
});

/**
 * @route   DELETE /api/v1/events/:id
 * @desc    Cancel (soft-delete) an event (owner NGO only)
 */
const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');

  if (event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not the owner of this event', 403, 'FORBIDDEN');
  }

  event.status = 'Cancelled';
  await event.save();

  // ── Broadcast cancellation hook (WebSockets + Email Alerts) ──
  await broadcastEventCancellation(event._id, event, req.app);

  await logAction(
    {
      userId: req.user.id,
      action: 'EVENT_CANCELLED',
      collection: 'Event',
      documentId: event._id,
    },
    req
  );

  return sendSuccess(res, event, 'Event cancelled');
});

module.exports = {
  requireApprovedNGO,
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};

