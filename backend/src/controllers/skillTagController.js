const SkillTag = require('../models/SkillTag');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const AppError = require('../utils/AppError');

/**
 * @route   GET /api/v1/skill-tags
 * @desc    Get all active skill tags (public)
 */
const getAllSkillTags = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = { isActive: true };
  if (category) filter.category = category;

  const tags = await SkillTag.find(filter).sort({ category: 1, name: 1 });
  return sendSuccess(res, tags, 'Skill tags retrieved successfully');
});

/**
 * @route   POST /api/v1/admin/skill-tags
 * @desc    Create a new skill tag (Admin only)
 */
const createSkillTag = asyncHandler(async (req, res) => {
  const { name, category, description } = req.body;

  const existing = await SkillTag.findOne({ name: name.toLowerCase().trim() });
  if (existing) {
    throw new AppError('Skill tag already exists', 409, 'DUPLICATE');
  }

  const tag = await SkillTag.create({ name, category, description });
  return sendSuccess(res, tag, 'Skill tag created', 201);
});

/**
 * @route   PATCH /api/v1/admin/skill-tags/:id
 * @desc    Update a skill tag (Admin only)
 */
const updateSkillTag = asyncHandler(async (req, res) => {
  const { name, category, description, isActive } = req.body;

  const tag = await SkillTag.findByIdAndUpdate(
    req.params.id,
    { ...(name && { name }), ...(category && { category }), ...(description !== undefined && { description }), ...(isActive !== undefined && { isActive }) },
    { new: true, runValidators: true }
  );

  if (!tag) throw new AppError('Skill tag not found', 404, 'NOT_FOUND');
  return sendSuccess(res, tag, 'Skill tag updated');
});

/**
 * @route   DELETE /api/v1/admin/skill-tags/:id
 * @desc    Soft-delete a skill tag (Admin only)
 */
const deleteSkillTag = asyncHandler(async (req, res) => {
  const tag = await SkillTag.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );

  if (!tag) throw new AppError('Skill tag not found', 404, 'NOT_FOUND');
  return sendSuccess(res, tag, 'Skill tag deactivated');
});

module.exports = { getAllSkillTags, createSkillTag, updateSkillTag, deleteSkillTag };

