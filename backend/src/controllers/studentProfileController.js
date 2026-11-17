const StudentProfile = require('../models/StudentProfile');
const SkillTag = require('../models/SkillTag');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');

/**
 * @route   GET /api/v1/students/profile
 * @desc    Get the authenticated student's profile
 * @access  Private (Student only)
 */
const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user.id });
  if (!profile) {
    throw new AppError('Student profile not found', 404, 'NOT_FOUND');
  }
  return sendSuccess(res, profile, 'Student profile retrieved');
});

/**
 * @route   PATCH /api/v1/students/profile
 * @desc    Update the authenticated student's profile
 * @access  Private (Student only)
 *
 * Allowed fields: department, city, skillTags, interests
 * skillTags are validated against the master SkillTag taxonomy.
 */
const updateMyProfile = asyncHandler(async (req, res) => {
  const { department, city, skillTags, interests } = req.body;

  // Validate skillTags against master taxonomy if provided
  if (skillTags && skillTags.length > 0) {
    const validTags = await SkillTag.find({
      name: { $in: skillTags.map((t) => t.toLowerCase().trim()) },
      isActive: true,
    });

    const validNames = validTags.map((t) => t.name);
    const invalidTags = skillTags.filter(
      (t) => !validNames.includes(t.toLowerCase().trim())
    );

    if (invalidTags.length > 0) {
      throw new AppError(
        `Invalid skill tags: ${invalidTags.join(', ')}. Tags must exist in the master taxonomy.`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  const updateFields = {};
  if (department !== undefined) updateFields.department = department;
  if (city !== undefined) updateFields.city = city;
  if (skillTags !== undefined) updateFields.skillTags = skillTags.map((t) => t.toLowerCase().trim());
  if (interests !== undefined) updateFields.interests = interests;

  const profile = await StudentProfile.findOneAndUpdate(
    { userId: req.user.id },
    updateFields,
    { new: true, runValidators: true }
  );

  if (!profile) {
    throw new AppError('Student profile not found', 404, 'NOT_FOUND');
  }

  return sendSuccess(res, profile, 'Student profile updated');
});

module.exports = { getMyProfile, updateMyProfile };

