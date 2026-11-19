const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { getRecommendations } = require('../controllers/recommendationController');

const router = express.Router();

// Enforce JWT authentication and strict Student role authorization
router.use(protect);
router.use(rbacMiddleware('Student'));

/**
 * @route   GET /api/v1/recommendations
 * @desc    Get personalized AI recommendations for the logged-in student
 * @access  Private (Student)
 */
router.get('/', getRecommendations);

module.exports = router;
