const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { getMyProfile, updateMyProfile } = require('../controllers/studentProfileController');

const router = express.Router();

// All routes require Student role
router.use(protect);
router.use(rbacMiddleware('Student'));

/**
 * @route   GET /api/v1/students/profile
 * @desc    Get authenticated student's profile
 */
router.get('/profile', getMyProfile);

/**
 * @route   PATCH /api/v1/students/profile
 * @desc    Update authenticated student's profile (department, city, skillTags, interests)
 */
router.patch('/profile', updateMyProfile);

module.exports = router;

