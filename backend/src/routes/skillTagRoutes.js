const express = require('express');
const { getAllSkillTags } = require('../controllers/skillTagController');

const router = express.Router();

/**
 * @route   GET /api/v1/skill-tags
 * @desc    Get all active skill tags (optionally filter by ?category=)
 * @access  Public
 */
router.get('/', getAllSkillTags);

module.exports = router;

