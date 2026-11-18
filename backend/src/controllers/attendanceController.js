const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const Event = require('../models/Event');
const AttendanceLog = require('../models/AttendanceLog');
const RSVP = require('../models/RSVP');
const StudentProfile = require('../models/StudentProfile');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const { logAction } = require('../services/auditLogger');

// ─── VT-BE-13: TOTP QR Generator ────────────────────────────────

/**
 * @route   GET /api/v1/attendance/qr-generate/:eventId
 * @desc    Generate (or reuse) a TOTP secret for the event and return
 *          the current 30-second rotating QR code as a base64 image.
 * @access  Private (NGO owner of the event)
 */
const generateQR = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  // Fetch event WITH the hidden totpSecret field
  const event = await Event.findById(eventId).select('+totpSecret');
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');

  // Only the owning NGO can generate the QR
  if (event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not the owner of this event', 403, 'FORBIDDEN');
  }

  if (event.status === 'Cancelled') {
    throw new AppError('Cannot generate QR for a cancelled event', 400, 'EVENT_CANCELLED');
  }

  // Generate TOTP secret once per event; persist it
  if (!event.totpSecret) {
    const secret = speakeasy.generateSecret({
      name: `VOLUNTECH:${event.title}`,
      length: 20,
    });
    event.totpSecret = secret.base32;
    await event.save();
  }

  // Generate the current TOTP token (rotates every 30 seconds)
  const token = speakeasy.totp({
    secret: event.totpSecret,
    encoding: 'base32',
    step: 30,
  });

  // Encode the token into a QR code as a base64 data-URI
  const qrDataUrl = await QRCode.toDataURL(token, {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
  });

  return sendSuccess(res, {
    eventId: event._id,
    eventTitle: event.title,
    qrCode: qrDataUrl,
    token, // current TOTP code (useful for manual testing in Postman)
    expiresInSeconds: 30 - (Math.floor(Date.now() / 1000) % 30),
  }, 'QR code generated');
});

// ─── VT-BE-14: Check-In ─────────────────────────────────────────

/**
 * @route   POST /api/v1/attendance/check-in/:eventId
 * @desc    Student checks in by submitting the current TOTP code shown
 *          on the NGO's QR screen. Idempotent – if already checked in,
 *          returns existing record.
 * @access  Private (Student with an accepted RSVP)
 * @body    { "token": "123456" }
 */
const checkIn = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { token } = req.body;
  const studentId = req.user.id;

  if (!token) {
    throw new AppError('TOTP token is required', 400, 'VALIDATION_ERROR');
  }

  // Load event with secret
  const event = await Event.findById(eventId).select('+totpSecret');
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  if (event.status !== 'Published') {
    throw new AppError('Event is not active', 400, 'EVENT_NOT_ACTIVE');
  }
  if (!event.totpSecret) {
    throw new AppError('QR attendance has not been enabled for this event', 400, 'TOTP_NOT_ENABLED');
  }

  // Verify the student has an Accepted RSVP
  const rsvp = await RSVP.findOne({ eventId, studentId, status: 'Accepted' });
  if (!rsvp) {
    throw new AppError('You must have an accepted RSVP to check in', 403, 'RSVP_NOT_ACCEPTED');
  }

  // ── Idempotency: if already checked in, return existing ──
  const existing = await AttendanceLog.findOne({ eventId, studentId });
  if (existing) {
    return sendSuccess(res, existing, 'Already checked in');
  }

  // Verify TOTP (allow ±1 step drift = 30 seconds tolerance)
  const isValid = speakeasy.totp.verify({
    secret: event.totpSecret,
    encoding: 'base32',
    token,
    step: 30,
    window: 1, // ±1 drift
  });

  if (!isValid) {
    throw new AppError('Invalid or expired QR code', 401, 'INVALID_TOTP');
  }

  // Create attendance record
  const attendance = await AttendanceLog.create({
    eventId,
    studentId,
    checkInAt: new Date(),
    status: 'CheckedIn',
  });

  await logAction(
    {
      userId: studentId,
      action: 'ATTENDANCE_CHECK_IN',
      collection: 'AttendanceLog',
      documentId: attendance._id,
      after: { eventId, studentId, checkInAt: attendance.checkInAt },
    },
    req
  );

  // Emit real-time update via Socket.io (if available)
  const io = req.app.get('io');
  if (io) {
    const count = await AttendanceLog.countDocuments({ eventId });
    io.to(`event:${eventId}`).emit('attendance:update', {
      eventId,
      liveCount: count,
      action: 'check-in',
      studentId,
    });
  }

  return sendSuccess(res, attendance, 'Checked in successfully', 201);
});

// ─── VT-BE-14: Check-Out ────────────────────────────────────────

/**
 * @route   POST /api/v1/attendance/check-out/:eventId
 * @desc    Student checks out. Calculates verifiedHours from check-in
 *          to check-out and updates totalPendingHours on StudentProfile.
 * @access  Private (Student)
 * @body    { "token": "123456" }
 */
const checkOut = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { token } = req.body;
  const studentId = req.user.id;

  if (!token) {
    throw new AppError('TOTP token is required', 400, 'VALIDATION_ERROR');
  }

  // Load event with secret
  const event = await Event.findById(eventId).select('+totpSecret');
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');
  if (!event.totpSecret) {
    throw new AppError('QR attendance has not been enabled for this event', 400, 'TOTP_NOT_ENABLED');
  }

  // Find existing attendance
  const attendance = await AttendanceLog.findOne({ eventId, studentId });
  if (!attendance) {
    throw new AppError('You have not checked in to this event', 400, 'NOT_CHECKED_IN');
  }

  // Idempotency: if already checked out, return existing
  if (attendance.status === 'CheckedOut') {
    return sendSuccess(res, attendance, 'Already checked out');
  }

  // Verify TOTP
  const isValid = speakeasy.totp.verify({
    secret: event.totpSecret,
    encoding: 'base32',
    token,
    step: 30,
    window: 1,
  });

  if (!isValid) {
    throw new AppError('Invalid or expired QR code', 401, 'INVALID_TOTP');
  }

  // Calculate verified hours
  const checkOutTime = new Date();
  const diffMs = checkOutTime - attendance.checkInAt;
  const verifiedHours = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

  attendance.checkOutAt = checkOutTime;
  attendance.verifiedHours = verifiedHours;
  attendance.status = 'CheckedOut';
  await attendance.save();

  // Update student's totalPendingHours
  await StudentProfile.findOneAndUpdate(
    { userId: studentId },
    { $inc: { totalPendingHours: verifiedHours } }
  );

  await logAction(
    {
      userId: studentId,
      action: 'ATTENDANCE_CHECK_OUT',
      collection: 'AttendanceLog',
      documentId: attendance._id,
      after: { checkOutAt: checkOutTime, verifiedHours },
    },
    req
  );

  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    const count = await AttendanceLog.countDocuments({ eventId, status: 'CheckedIn' });
    io.to(`event:${eventId}`).emit('attendance:update', {
      eventId,
      liveCount: count,
      action: 'check-out',
      studentId,
      verifiedHours,
    });
  }

  return sendSuccess(res, attendance, `Checked out – ${verifiedHours} hours recorded`);
});

// ─── Get live attendance count ───────────────────────────────────

/**
 * @route   GET /api/v1/attendance/live/:eventId
 * @desc    Get the current live attendance count for an event
 * @access  Public
 */
const getLiveCount = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');

  const totalCheckedIn = await AttendanceLog.countDocuments({ eventId });
  const currentlyPresent = await AttendanceLog.countDocuments({ eventId, status: 'CheckedIn' });
  const checkedOut = await AttendanceLog.countDocuments({ eventId, status: 'CheckedOut' });

  return sendSuccess(res, {
    eventId,
    totalCheckedIn,
    currentlyPresent,
    checkedOut,
  }, 'Live attendance count');
});

module.exports = { generateQR, checkIn, checkOut, getLiveCount };
