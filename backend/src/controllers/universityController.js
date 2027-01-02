const mongoose = require('mongoose');
const AttendanceLog = require('../models/AttendanceLog');
const StudentProfile = require('../models/StudentProfile');
const UniversityAdminProfile = require('../models/UniversityAdminProfile');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const { logAction } = require('../services/auditLogger');
const { buildUniversityFilter } = require('../utils/universityAliases');
const {
  aggregateStudentApprovedHours,
  checkAndAwardMilestoneBadges,
} = require('../services/badgeService');

/**
 * Helper to get the university name of the requesting admin.
 * SystemAdmin can inspect all or specify ?university=
 */
async function getAdminUniversity(req) {
  if (req.user.role === 'SystemAdmin') {
    return req.query.university || null;
  }
  const adminProfile = await UniversityAdminProfile.findOne({ userId: req.user.id });
  if (!adminProfile) {
    throw new AppError('University Admin profile not found.', 404, 'NOT_FOUND');
  }
  return adminProfile.universityName;
}

/**
 * @route   GET /api/v1/university/approvals
 * @desc    Get attendance records awaiting university approval
 * @access  Private (UniversityAdmin, SystemAdmin)
 */
const getPendingApprovals = asyncHandler(async (req, res) => {
  const universityName = await getAdminUniversity(req);
  const { department, status = 'Pending', page = 1, limit = 20 } = req.query;

  // Filter students by university (including short/long aliases) and department if specified
  const studentFilter = {
    ...buildUniversityFilter(universityName),
  };
  if (department) {
    studentFilter.department = department;
  }

  const matchingStudents = await StudentProfile.find(studentFilter).select('userId registrationNumber department universityName');
  const studentUserIds = matchingStudents.map((s) => s.userId);

  // Map student info by userId for fast lookups
  const studentMap = {};
  matchingStudents.forEach((s) => {
    studentMap[s.userId.toString()] = {
      registrationNumber: s.registrationNumber,
      department: s.department,
      universityName: s.universityName,
    };
  });

  const parsedLimit = Math.min(parseInt(limit, 10) || 20, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * parsedLimit;

  const query = {
    studentId: { $in: studentUserIds },
    approvalStatus: status,
  };

  const total = await AttendanceLog.countDocuments(query);
  const logs = await AttendanceLog.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parsedLimit)
    .populate('studentId', 'name email')
    .populate('eventId', 'title hoursAwarded location startDate endDate')
    .populate('approvedBy', 'name email')
    .lean();

  const formattedLogs = logs.map((log) => ({
    ...log,
    studentAcademicInfo: studentMap[log.studentId?._id?.toString()] || null,
  }));

  return sendSuccess(
    res,
    {
      total,
      page: parseInt(page, 10) || 1,
      limit: parsedLimit,
      university: universityName || 'ALL_UNIVERSITIES',
      approvals: formattedLogs,
    },
    'Pending approvals retrieved successfully'
  );
});

/**
 * @route   PATCH /api/v1/university/batch-approve
 * @desc    Batch approve volunteer attendance logs using updateMany
 *          and trigger badge milestone evaluation
 * @access  Private (UniversityAdmin, SystemAdmin)
 * @body    { "attendanceIds": ["id1", "id2", ...] }
 */
const batchApprove = asyncHandler(async (req, res) => {
  const { attendanceIds } = req.body;

  if (!Array.isArray(attendanceIds) || attendanceIds.length === 0) {
    throw new AppError('attendanceIds array is required and must contain at least one ID.', 400, 'VALIDATION_ERROR');
  }

  // Convert to valid ObjectIds
  const validIds = attendanceIds
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  if (validIds.length === 0) {
    throw new AppError('No valid MongoDB ObjectIDs provided in attendanceIds.', 400, 'VALIDATION_ERROR');
  }

  // Find all targeted pending logs
  const pendingLogs = await AttendanceLog.find({
    _id: { $in: validIds },
    approvalStatus: 'Pending',
  });

  if (pendingLogs.length === 0) {
    return sendSuccess(res, { modifiedCount: 0 }, 'No pending attendance records found to approve.');
  }

  const now = new Date();

  // ── High performance updateMany ──
  const updateResult = await AttendanceLog.updateMany(
    { _id: { $in: pendingLogs.map((l) => l._id) } },
    {
      $set: {
        approvalStatus: 'Approved',
        approvedBy: req.user.id,
        approvedAt: now,
      },
    }
  );

  // Group approved hours by student
  const studentHoursMap = {};
  for (const log of pendingLogs) {
    const sId = log.studentId.toString();
    studentHoursMap[sId] = (studentHoursMap[sId] || 0) + (log.verifiedHours || 0);
  }

  const studentMilestoneUpdates = [];

  // Update each student profile & award milestone badges
  for (const [studentIdStr, hoursApproved] of Object.entries(studentHoursMap)) {
    // Deduct from pending, add to approved hours
    const profile = await StudentProfile.findOneAndUpdate(
      { userId: studentIdStr },
      {
        $inc: {
          totalApprovedHours: hoursApproved,
          totalPendingHours: -Math.min(hoursApproved, 999999), // prevent negative if drift
        },
      },
      { new: true }
    );

    if (profile) {
      // Ensure totalPendingHours is not negative
      if (profile.totalPendingHours < 0) {
        profile.totalPendingHours = 0;
        await profile.save();
      }

      // Check and award milestone badges (Bronze 50h, Silver 100h, Gold 200h)
      const newBadges = await checkAndAwardMilestoneBadges(studentIdStr, profile.totalApprovedHours);
      if (newBadges.length > 0) {
        studentMilestoneUpdates.push({ studentId: studentIdStr, newBadges });
      }
    }
  }

  // ── Record in AuditLog ──
  await logAction(
    {
      userId: req.user.id,
      action: 'UNIVERSITY_BATCH_APPROVE',
      collection: 'AttendanceLog',
      after: {
        approvedCount: updateResult.modifiedCount,
        attendanceIds: pendingLogs.map((l) => l._id),
        newBadgesAwarded: studentMilestoneUpdates,
      },
    },
    req
  );

  return sendSuccess(
    res,
    {
      approvedCount: updateResult.modifiedCount,
      affectedStudents: Object.keys(studentHoursMap).length,
      studentMilestoneUpdates,
    },
    `Successfully batch-approved ${updateResult.modifiedCount} attendance records.`
  );
});

/**
 * @route   PATCH /api/v1/university/dispute/:id
 * @desc    Dispute an attendance log with a reason and write to AuditLog
 * @access  Private (UniversityAdmin, SystemAdmin)
 * @body    { "reason": "Student was not present during verification" }
 */
const disputeAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    throw new AppError('Dispute reason is required.', 400, 'DISPUTE_REASON_REQUIRED');
  }

  const attendance = await AttendanceLog.findById(id);
  if (!attendance) {
    throw new AppError('Attendance record not found.', 404, 'NOT_FOUND');
  }

  const beforeSnapshot = attendance.toObject();

  attendance.approvalStatus = 'Disputed';
  attendance.disputeReason = reason.trim();
  await attendance.save();

  // Deduct from student's totalPendingHours since attendance is disputed
  if (attendance.verifiedHours > 0) {
    await StudentProfile.findOneAndUpdate(
      { userId: attendance.studentId },
      { $inc: { totalPendingHours: -attendance.verifiedHours } }
    );
  }

  // ── Write to immutable AuditLog (VT-BE-20 explicit requirement) ──
  await logAction(
    {
      userId: req.user.id,
      action: 'UNIVERSITY_DISPUTE_ATTENDANCE',
      collection: 'AttendanceLog',
      documentId: attendance._id,
      before: beforeSnapshot,
      after: {
        approvalStatus: 'Disputed',
        disputeReason: reason.trim(),
        studentId: attendance.studentId,
        eventId: attendance.eventId,
      },
    },
    req
  );

  return sendSuccess(
    res,
    attendance,
    'Attendance record has been flagged as disputed.'
  );
});

module.exports = {
  getPendingApprovals,
  batchApprove,
  disputeAttendance,
};
