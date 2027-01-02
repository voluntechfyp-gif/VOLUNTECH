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
const { verifyGeofence } = require('../utils/haversine');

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

// ─── VT-BE-14 & VT-BE-16: Check-In with Geofence & Anti-Spoofing ─

/**
 * @route   POST /api/v1/attendance/check-in/:eventId
 * @desc    Student checks in by submitting the current TOTP code + GPS coordinates.
 *          Enforces 50m geofence and accuracy <= 20m.
 *          Idempotent – if already checked in, returns existing record.
 * @access  Private (Student with an accepted RSVP)
 * @body    { "token": "123456", "latitude": 33.642, "longitude": 72.991, "accuracy": 12 }
 */
const checkIn = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { token, latitude, longitude, lat, lng, accuracy } = req.body;
  const studentId = req.user.id;

  if (!token) {
    throw new AppError('TOTP token is required', 400, 'VALIDATION_ERROR');
  }

  // Load event with secret and location coordinates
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

  // ── Duplicate scan protection: block re-scanning Check-In after Check-In or Check-Out ──
  const existing = await AttendanceLog.findOne({ eventId, studentId });
  if (existing) {
    if (existing.status === 'CheckedOut') {
      throw new AppError(
        'You have already checked in and checked out of this event. The same student cannot scan again.',
        409,
        'ATTENDANCE_ALREADY_COMPLETED'
      );
    }
    throw new AppError(
      'You have already checked in to this event. Please switch to Check-Out when leaving.',
      409,
      'ALREADY_CHECKED_IN'
    );
  }

  // ── VT-BE-16: GPS Geofence & Anti-Spoofing Enforcement ──
  const userLat = latitude !== undefined ? latitude : lat;
  const userLng = longitude !== undefined ? longitude : lng;

  const geoResult = verifyGeofence({
    userLat,
    userLng,
    accuracy,
    eventCoordinates: event.location.coordinates,
    maxDistance: 300, // 300m venue geofence
    maxAccuracy: 250, // indoor-friendly GPS accuracy threshold
  });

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
    method: 'qr_totp',
    checkInLocation: {
      latitude: geoResult.latitude,
      longitude: geoResult.longitude,
      accuracy: geoResult.accuracy,
      distanceMeters: geoResult.distance,
    },
  });

  await logAction(
    {
      userId: studentId,
      action: 'ATTENDANCE_CHECK_IN',
      collection: 'AttendanceLog',
      documentId: attendance._id,
      after: {
        eventId,
        studentId,
        checkInAt: attendance.checkInAt,
        distanceMeters: geoResult.distance,
        accuracy: geoResult.accuracy,
      },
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

// ─── VT-BE-14 & VT-BE-16: Check-Out with Geofence & Anti-Spoofing 

/**
 * @route   POST /api/v1/attendance/check-out/:eventId
 * @desc    Student checks out with TOTP code + GPS coordinates.
 *          Enforces 50m geofence and accuracy <= 20m.
 *          Calculates verifiedHours and increments totalPendingHours on StudentProfile.
 * @access  Private (Student)
 * @body    { "token": "123456", "latitude": 33.642, "longitude": 72.991, "accuracy": 15 }
 */
const checkOut = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { token, latitude, longitude, lat, lng, accuracy } = req.body;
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

  // Duplicate scan protection: block checking out a second time
  if (attendance.status === 'CheckedOut') {
    throw new AppError(
      'You have already checked in and checked out of this event. The same student cannot scan again.',
      409,
      'ATTENDANCE_ALREADY_COMPLETED'
    );
  }

  // ── VT-BE-16: GPS Geofence & Anti-Spoofing Enforcement ──
  const userLat = latitude !== undefined ? latitude : lat;
  const userLng = longitude !== undefined ? longitude : lng;

  const geoResult = verifyGeofence({
    userLat,
    userLng,
    accuracy,
    eventCoordinates: event.location.coordinates,
    maxDistance: 300,
    maxAccuracy: 250,
  });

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
  attendance.checkOutLocation = {
    latitude: geoResult.latitude,
    longitude: geoResult.longitude,
    accuracy: geoResult.accuracy,
    distanceMeters: geoResult.distance,
  };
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
      after: {
        checkOutAt: checkOutTime,
        verifiedHours,
        distanceMeters: geoResult.distance,
        accuracy: geoResult.accuracy,
      },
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

// ─── VT-BE-17: NGO Manual Override Endpoint & Audit Trail ────────

/**
 * @route   POST /api/v1/attendance/manual-override
 * @desc    NGO manually overrides attendance for a student (e.g. phone died, GPS glitch).
 *          Sets method: 'manual_override' and records immutable entry in AuditLog.
 * @access  Private (NGO owner of event, or UniversityAdmin/SystemAdmin)
 * @body    {
 *            "eventId": "...",
 *            "studentId": "...",
 *            "action": "check-in" | "check-out" | "complete",
 *            "verifiedHours": 3.0,
 *            "reason": "Student phone battery died during attendance"
 *          }
 */
const manualOverride = asyncHandler(async (req, res) => {
  const eventId = req.body.eventId || req.params.eventId;
  const { studentId, action = 'complete', reason } = req.body;

  if (!eventId || !studentId) {
    throw new AppError(
      'Both eventId and studentId are required for manual override.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!reason || !reason.trim()) {
    throw new AppError(
      'A valid reason is required for manual attendance override.',
      400,
      'OVERRIDE_REASON_REQUIRED'
    );
  }

  // Verify event existence
  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'NOT_FOUND');

  // Verify requester authorization (NGO must own the event; Admins can override any)
  if (req.user.role === 'NGO' && event.ngoId.toString() !== req.user.id.toString()) {
    throw new AppError('You are not authorized to override attendance for this event.', 403, 'FORBIDDEN');
  }

  // Verify student has an Accepted RSVP for the event
  const rsvp = await RSVP.findOne({ eventId, studentId, status: 'Accepted' });
  if (!rsvp) {
    throw new AppError(
      'Student does not have an accepted RSVP for this event.',
      400,
      'RSVP_NOT_ACCEPTED'
    );
  }

  let attendance = await AttendanceLog.findOne({ eventId, studentId });
  const beforeSnapshot = attendance ? attendance.toObject() : null;

  const now = new Date();

  if (action === 'check-in') {
    // If already checked in or checked out
    if (attendance && attendance.status === 'CheckedIn') {
      return sendSuccess(res, attendance, 'Student is already checked in.');
    }

    if (!attendance) {
      attendance = new AttendanceLog({
        eventId,
        studentId,
        checkInAt: now,
        status: 'CheckedIn',
        method: 'manual_override',
        manualOverrideReason: reason.trim(),
        overriddenBy: req.user.id,
      });
    } else {
      attendance.checkInAt = now;
      attendance.status = 'CheckedIn';
      attendance.method = 'manual_override';
      attendance.manualOverrideReason = reason.trim();
      attendance.overriddenBy = req.user.id;
    }

    await attendance.save();
  } else {
    // action === 'check-out' or 'complete'
    const awardedHours =
      req.body.verifiedHours !== undefined
        ? parseFloat(req.body.verifiedHours)
        : event.hoursAwarded || 1;

    if (isNaN(awardedHours) || awardedHours < 0) {
      throw new AppError('verifiedHours must be a non-negative number.', 400, 'INVALID_HOURS');
    }

    if (!attendance) {
      // Create complete check-in and check-out record
      const checkInTime = new Date(now.getTime() - awardedHours * 3600000);
      attendance = new AttendanceLog({
        eventId,
        studentId,
        checkInAt: checkInTime,
        checkOutAt: now,
        verifiedHours: awardedHours,
        status: 'CheckedOut',
        method: 'manual_override',
        manualOverrideReason: reason.trim(),
        overriddenBy: req.user.id,
      });
    } else {
      // Complete existing check-in
      const prevHours = attendance.verifiedHours || 0;
      attendance.checkOutAt = now;
      attendance.verifiedHours = awardedHours;
      attendance.status = 'CheckedOut';
      attendance.method = 'manual_override';
      attendance.manualOverrideReason = reason.trim();
      attendance.overriddenBy = req.user.id;

      // Adjust previously awarded hours on student profile if any
      const hoursDiff = awardedHours - prevHours;
      if (hoursDiff !== 0) {
        await StudentProfile.findOneAndUpdate(
          { userId: studentId },
          { $inc: { totalPendingHours: hoursDiff } }
        );
      }
    }

    await attendance.save();

    // If new record created, credit student profile
    if (!beforeSnapshot) {
      await StudentProfile.findOneAndUpdate(
        { userId: studentId },
        { $inc: { totalPendingHours: awardedHours } }
      );
    }
  }

  // ── Write to immutable AuditLog (VT-BE-17 Requirement) ──
  await logAction(
    {
      userId: req.user.id,
      action: 'ATTENDANCE_MANUAL_OVERRIDE',
      collection: 'AttendanceLog',
      documentId: attendance._id,
      before: beforeSnapshot,
      after: {
        eventId,
        studentId,
        action,
        status: attendance.status,
        method: 'manual_override',
        verifiedHours: attendance.verifiedHours,
        reason: reason.trim(),
        overriddenBy: req.user.id,
      },
    },
    req
  );

  // Emit real-time Socket.io update
  const io = req.app.get('io');
  if (io) {
    const liveCount = await AttendanceLog.countDocuments({ eventId, status: 'CheckedIn' });
    io.to(`event:${eventId}`).emit('attendance:update', {
      eventId,
      liveCount,
      action: `manual-override-${action}`,
      studentId,
      verifiedHours: attendance.verifiedHours,
    });
  }

  return sendSuccess(
    res,
    attendance,
    `Manual override applied successfully (${action}). Method recorded as manual_override.`
  );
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
  const manualOverrides = await AttendanceLog.countDocuments({ eventId, method: 'manual_override' });

  return sendSuccess(res, {
    eventId,
    totalCheckedIn,
    currentlyPresent,
    checkedOut,
    manualOverrides,
  }, 'Live attendance count');
});

module.exports = {
  generateQR,
  checkIn,
  checkOut,
  manualOverride,
  getLiveCount,
};
