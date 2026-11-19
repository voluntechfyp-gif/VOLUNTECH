const mongoose = require('mongoose');
const AttendanceLog = require('../models/AttendanceLog');
const StudentProfile = require('../models/StudentProfile');
const logger = require('../utils/logger');

const BADGE_DEFINITIONS = [
  { name: 'Bronze', hoursThreshold: 50, description: 'Completed 50 hours of verified community volunteering.' },
  { name: 'Silver', hoursThreshold: 100, description: 'Completed 100 hours of verified community volunteering.' },
  { name: 'Gold', hoursThreshold: 200, description: 'Completed 200 hours of outstanding community volunteering.' },
];

/**
 * Aggregates approved volunteer hours for a student directly from AttendanceLogs.
 *
 * @param {string|import('mongoose').Types.ObjectId} studentUserId
 * @returns {Promise<{ totalApprovedHours: number, approvedCount: number }>}
 */
async function aggregateStudentApprovedHours(studentUserId) {
  const objectId = typeof studentUserId === 'string'
    ? new mongoose.Types.ObjectId(studentUserId)
    : studentUserId;

  const result = await AttendanceLog.aggregate([
    {
      $match: {
        studentId: objectId,
        approvalStatus: 'Approved',
      },
    },
    {
      $group: {
        _id: '$studentId',
        totalApprovedHours: { $sum: '$verifiedHours' },
        approvedCount: { $sum: 1 },
      },
    },
  ]);

  if (!result || result.length === 0) {
    return { totalApprovedHours: 0, approvedCount: 0 };
  }

  return {
    totalApprovedHours: parseFloat(result[0].totalApprovedHours.toFixed(2)),
    approvedCount: result[0].approvedCount,
  };
}

/**
 * Checks milestone thresholds for student's approved hours and awards any new badges.
 *
 * @param {string|import('mongoose').Types.ObjectId} studentUserId
 * @param {number} currentTotalApprovedHours
 * @returns {Promise<Array<string>>} Array of newly awarded badge names
 */
async function checkAndAwardMilestoneBadges(studentUserId, currentTotalApprovedHours) {
  const profile = await StudentProfile.findOne({ userId: studentUserId });
  if (!profile) return [];

  const existingBadgeNames = new Set((profile.badges || []).map((b) => b.name));
  const newlyAwarded = [];

  for (const def of BADGE_DEFINITIONS) {
    if (currentTotalApprovedHours >= def.hoursThreshold && !existingBadgeNames.has(def.name)) {
      profile.badges.push({
        name: def.name,
        hoursThreshold: def.hoursThreshold,
        description: def.description,
        awardedAt: new Date(),
      });
      newlyAwarded.push(def.name);
      logger.info(
        `Milestone Badge Awarded: ${def.name} (${def.hoursThreshold}h) to student ${studentUserId}`
      );
    }
  }

  if (newlyAwarded.length > 0) {
    await profile.save();
  }

  return newlyAwarded;
}

module.exports = {
  BADGE_DEFINITIONS,
  aggregateStudentApprovedHours,
  checkAndAwardMilestoneBadges,
};
