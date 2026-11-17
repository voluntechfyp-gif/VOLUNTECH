const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { createSkillTag, updateSkillTag, deleteSkillTag } = require('../controllers/skillTagController');

const router = express.Router();

// All routes here require admin access
router.use(protect);
router.use(rbacMiddleware('SystemAdmin', 'UniversityAdmin'));

/**
 * @route   POST /api/v1/admin/skill-tags
 * @desc    Create a new skill tag
 */
router.post('/skill-tags', createSkillTag);

/**
 * @route   PATCH /api/v1/admin/skill-tags/:id
 * @desc    Update a skill tag
 */
router.patch('/skill-tags/:id', updateSkillTag);

/**
 * @route   DELETE /api/v1/admin/skill-tags/:id
 * @desc    Soft-delete (deactivate) a skill tag
 */
router.delete('/skill-tags/:id', deleteSkillTag);

module.exports = router;

