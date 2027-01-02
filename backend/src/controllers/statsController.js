const { Parser } = require('json2csv');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const AttendanceLog = require('../models/AttendanceLog');
const StudentProfile = require('../models/StudentProfile');
const NGOProfile = require('../models/NGOProfile');
const UniversityAdminProfile = require('../models/UniversityAdminProfile');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const { buildUniversityFilter } = require('../utils/universityAliases');

/**
 * @route   GET /api/v1/events/:id/roster.csv
 * @desc    Export attendee roster for an event in CSV format (json2csv)
 * @access  Private (NGO owner of event, or UniversityAdmin/SystemAdmin)
 */
const exportEventRosterCsv = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const event = await Event.findById(id);
  if (!event) throw new AppError('Event not found.', 404, 'NOT_FOUND');

  // Verify ownership or admin privileges
  const isOwner = event.ngoId.toString() === req.user.id.toString();
  const isAdmin = ['SystemAdmin', 'UniversityAdmin'].includes(req.user.role);
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to export this event roster.', 403, 'FORBIDDEN');
  }

  // Fetch all attendance logs for this event
  const attendanceLogs = await AttendanceLog.find({ eventId: id })
    .populate('studentId', 'name email')
    .lean();

  // Fetch academic profiles for student users
  const studentUserIds = attendanceLogs
    .map((log) => log.studentId?._id)
    .filter(Boolean);

  const studentProfiles = await StudentProfile.find({ userId: { $in: studentUserIds } }).lean();
  const profileMap = {};
  studentProfiles.forEach((p) => {
    profileMap[p.userId.toString()] = p;
  });

  const fields = [
    'Student Name',
    'Email',
    'University',
    'Registration Number',
    'Department',
    'Check-In Time',
    'Check-Out Time',
    'Verified Hours',
    'Attendance Status',
    'Verification Method',
    'University Approval',
    'Dispute Reason',
  ];

  const data = attendanceLogs.map((log) => {
    const studentUser = log.studentId || {};
    const profile = profileMap[studentUser._id?.toString()] || {};

    return {
      'Student Name': studentUser.name || 'N/A',
      'Email': studentUser.email || 'N/A',
      'University': profile.universityName || 'N/A',
      'Registration Number': profile.registrationNumber || 'N/A',
      'Department': profile.department || 'N/A',
      'Check-In Time': log.checkInAt ? new Date(log.checkInAt).toISOString() : 'N/A',
      'Check-Out Time': log.checkOutAt ? new Date(log.checkOutAt).toISOString() : 'N/A',
      'Verified Hours': log.verifiedHours || 0,
      'Attendance Status': log.status || 'N/A',
      'Verification Method': log.method || 'qr_totp',
      'University Approval': log.approvalStatus || 'Pending',
      'Dispute Reason': log.disputeReason || 'None',
    };
  });

  const json2csvParser = new Parser({ fields });
  const csv = json2csvParser.parse(data);

  const safeTitle = (event.title || 'Event').replace(/[^a-zA-Z0-9_-]/g, '_');
  res.header('Content-Type', 'text/csv');
  res.attachment(`Event-Roster-${safeTitle}.csv`);

  return res.send(csv);
});

/**
 * @route   GET /api/v1/ngo/dashboard/stats
 * @desc    Get dashboard metrics and impact stats for the authenticated NGO
 * @access  Private (NGO only)
 */
const getNgoDashboardStats = asyncHandler(async (req, res) => {
  const ngoUserId = req.user.id;

  // Find all events owned by this NGO
  const events = await Event.find({ ngoId: ngoUserId }).select('_id status currentVolunteers maxVolunteers hoursAwarded');
  const eventIds = events.map((e) => e._id);

  const totalEvents = events.length;
  const publishedEvents = events.filter((e) => e.status === 'Published').length;
  const completedEvents = events.filter((e) => e.status === 'Completed').length;

  // Aggregate RSVP applicant numbers
  const totalRsvps = await RSVP.countDocuments({ eventId: { $in: eventIds } });
  const acceptedVolunteers = await RSVP.countDocuments({ eventId: { $in: eventIds }, status: 'Accepted' });

  // Aggregate attendance logs
  const attendanceAgg = await AttendanceLog.aggregate([
    { $match: { eventId: { $in: eventIds } } },
    {
      $group: {
        _id: null,
        totalHoursDelivered: { $sum: '$verifiedHours' },
        totalCheckIns: { $sum: 1 },
      },
    },
  ]);

  const totalHoursDelivered = parseFloat((attendanceAgg[0]?.totalHoursDelivered || 0).toFixed(2));
  const totalAttendees = attendanceAgg[0]?.totalCheckIns || 0;

  const pendingHoursApprovals = await AttendanceLog.countDocuments({
    eventId: { $in: eventIds },
    approvalStatus: 'Pending',
  });

  const approvedHoursRecords = await AttendanceLog.countDocuments({
    eventId: { $in: eventIds },
    approvalStatus: 'Approved',
  });

  return sendSuccess(
    res,
    {
      events: {
        total: totalEvents,
        published: publishedEvents,
        completed: completedEvents,
      },
      volunteers: {
        totalRsvps,
        accepted: acceptedVolunteers,
        attended: totalAttendees,
      },
      hours: {
        totalDelivered: totalHoursDelivered,
        recordsPendingApproval: pendingHoursApprovals,
        recordsApproved: approvedHoursRecords,
      },
    },
    'NGO dashboard stats retrieved successfully'
  );
});

/**
 * @route   GET /api/v1/admin/stats
 * @desc    Get institution/platform-wide volunteering metrics
 * @access  Private (UniversityAdmin, SystemAdmin)
 */
const getAdminStats = asyncHandler(async (req, res) => {
  let universityName = null;

  if (req.user.role === 'UniversityAdmin') {
    const adminProfile = await UniversityAdminProfile.findOne({ userId: req.user.id });
    universityName = adminProfile?.universityName || null;
  } else if (req.query.university) {
    universityName = req.query.university;
  }

  // Student filter by university (matching short & full campus names) if applicable
  const studentFilter = buildUniversityFilter(universityName);

  const totalStudents = await StudentProfile.countDocuments(studentFilter);

  // Hours aggregation
  const hoursAgg = await StudentProfile.aggregate([
    { $match: studentFilter },
    {
      $group: {
        _id: null,
        totalApprovedHours: { $sum: '$totalApprovedHours' },
        totalPendingHours: { $sum: '$totalPendingHours' },
      },
    },
  ]);

  const totalApprovedHours = parseFloat((hoursAgg[0]?.totalApprovedHours || 0).toFixed(2));
  const totalPendingHours = parseFloat((hoursAgg[0]?.totalPendingHours || 0).toFixed(2));

  // Count badges awarded
  const badgeAgg = await StudentProfile.aggregate([
    { $match: studentFilter },
    { $unwind: '$badges' },
    {
      $group: {
        _id: '$badges.name',
        count: { $sum: 1 },
      },
    },
  ]);

  const badgeCounts = { Bronze: 0, Silver: 0, Gold: 0 };
  badgeAgg.forEach((b) => {
    if (b._id && badgeCounts[b._id] !== undefined) {
      badgeCounts[b._id] = b.count;
    }
  });

  // NGO & Event metrics
  const totalNgos = await NGOProfile.countDocuments();
  const approvedNgos = await NGOProfile.countDocuments({ verificationStatus: 'Approved' });
  const pendingNgos = await NGOProfile.countDocuments({ verificationStatus: 'Pending' });

  const totalEvents = await Event.countDocuments();
  const activeEvents = await Event.countDocuments({ status: 'Published' });

  return sendSuccess(
    res,
    {
      scope: universityName ? `University: ${universityName}` : 'SYSTEM_WIDE',
      students: {
        totalRegistered: totalStudents,
        totalApprovedHours,
        totalPendingHours,
        badgesAwarded: badgeCounts,
      },
      ngos: {
        total: totalNgos,
        approved: approvedNgos,
        pendingVerification: pendingNgos,
      },
      events: {
        total: totalEvents,
        active: activeEvents,
      },
    },
    'Admin statistics retrieved successfully'
  );
});

module.exports = {
  exportEventRosterCsv,
  getNgoDashboardStats,
  getAdminStats,
};
