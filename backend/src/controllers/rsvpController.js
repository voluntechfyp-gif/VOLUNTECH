const mongoose = require('mongoose');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const { logAction } = require('../services/auditLogger');

/**
 * @route   POST /api/v1/rsvp/:eventId/apply
 * @desc    Student applies to an event (atomic capacity check)
 * @access  Private (Student only)
 */
const applyToEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const studentId = req.user.id;

  // Check event exists and is Published
  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  if (event.status !== 'Published') {
    throw new AppError('This event is not accepting applications', 400, 'EVENT_NOT_OPEN');
  }

  // Check for duplicate RSVP
  const existing = await RSVP.findOne({ eventId, studentId });
  if (existing) {
    throw new AppError('You have already applied to this event', 409, 'DUPLICATE_RSVP');
  }

  // ── Atomic capacity check ──────────────────────────────────────
  // Uses findOneAndUpdate with a filter condition:
  //   currentVolunteers < maxVolunteers
  // If no document matches the filter, the event is full.
  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'Published',
      $expr: { $lt: ['$currentVolunteers', '$maxVolunteers'] },
    },
    { $inc: { currentVolunteers: 1 } },
    { new: true }
  );

  if (!updated) {
    throw new AppError('Event is full – no spots available', 400, 'EVENT_FULL');
  }

  // Create the RSVP record
  const rsvp = await RSVP.create({ eventId, studentId });

  await logAction(
    {
      userId: studentId,
      action: 'RSVP_APPLIED',
      collection: 'RSVP',
      documentId: rsvp._id,
      after: { eventId, studentId },
    },
    req
  );

  return sendSuccess(res, rsvp, 'Application submitted', 201);
});

/**
 * @route   DELETE /api/v1/rsvp/:eventId/withdraw
 * @desc    Student withdraws their RSVP
 * @access  Private (Student only)
 */
const withdrawRSVP = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const studentId = req.user.id;

  const rsvp = await RSVP.findOne({ eventId, studentId });
  if (!rsvp) {
    throw new AppError('RSVP not found', 404, 'NOT_FOUND');
  }

  if (rsvp.status === 'Withdrawn') {
    throw new AppError('RSVP already withdrawn', 400, 'ALREADY_WITHDRAWN');
  }

  rsvp.status = 'Withdrawn';
  await rsvp.save();

  // Decrement currentVolunteers (only if it was counted)
  await Event.findByIdAndUpdate(eventId, { $inc: { currentVolunteers: -1 } });

  await logAction(
    {
      userId: studentId,
      action: 'RSVP_WITHDRAWN',
      collection: 'RSVP',
      documentId: rsvp._id,
    },
    req
  );

  return sendSuccess(res, rsvp, 'RSVP withdrawn');
});

/**
 * @route   PATCH /api/v1/rsvp/:eventId/respond/:rsvpId
 * @desc    NGO owner accepts or rejects an RSVP application
 * @access  Private (NGO only – must own the event)
 *
 * Body: { status: 'Accepted' | 'Rejected' }
 */
const respondToRSVP = asyncHandler(async (req, res) => {
  const { eventId, rsvpId } = req.params;
  const { status } = req.body;

  if (!['Accepted', 'Rejected'].includes(status)) {
    throw new AppError('Status must be Accepted or Rejected', 400, 'VALIDATION_ERROR');
  }

  // Verify event ownership
  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  if (event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not the owner of this event', 403, 'FORBIDDEN');
  }

  const rsvp = await RSVP.findById(rsvpId);
  if (!rsvp || rsvp.eventId.toString() !== eventId) {
    throw new AppError('RSVP not found for this event', 404, 'NOT_FOUND');
  }

  const beforeStatus = rsvp.status;
  rsvp.status = status;
  rsvp.respondedAt = new Date();
  await rsvp.save();

  // If rejected, free up the slot
  if (status === 'Rejected' && beforeStatus !== 'Rejected' && beforeStatus !== 'Withdrawn') {
    await Event.findByIdAndUpdate(eventId, { $inc: { currentVolunteers: -1 } });
  }

  await logAction(
    {
      userId: req.user.id,
      action: `RSVP_${status.toUpperCase()}`,
      collection: 'RSVP',
      documentId: rsvp._id,
      before: { status: beforeStatus },
      after: { status },
    },
    req
  );

  return sendSuccess(res, rsvp, `RSVP ${status.toLowerCase()}`);
});

/**
 * @route   GET /api/v1/rsvp/:eventId/applicants
 * @desc    List all applicants for an event (NGO owner only)
 * @access  Private (NGO only)
 */
const getApplicants = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  if (event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not the owner of this event', 403, 'FORBIDDEN');
  }

  const { status: filterStatus } = req.query;
  const filter = { eventId };
  if (filterStatus) filter.status = filterStatus;

  const applicants = await RSVP.find(filter)
    .populate('studentId', 'name email')
    .sort({ appliedAt: -1 });

  return sendSuccess(res, applicants, 'Applicants retrieved');
});

/**
 * @route   GET /api/v1/rsvp/my-applications
 * @desc    Get all RSVPs for the authenticated student
 * @access  Private (Student only)
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const rsvps = await RSVP.find({ studentId: req.user.id })
    .populate('eventId', 'title startDate endDate status location')
    .sort({ appliedAt: -1 });

  return sendSuccess(res, rsvps, 'My applications retrieved');
});

module.exports = {
  applyToEvent,
  withdrawRSVP,
  respondToRSVP,
  getApplicants,
  getMyApplications,
};

