const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const {
  downloadTranscript,
  verifyTranscript,
} = require('../controllers/portfolioController');

const router = express.Router();

/**
 * @route   GET /api/v1/portfolio/verify/:trackingId
 * @desc    Public verification of signed volunteer transcript
 * @access  Public
 */
router.get('/verify/:trackingId', verifyTranscript);

/**
 * @route   GET /api/v1/portfolio/transcript/download
 * @desc    Download signed PDF transcript (Student only)
 * @access  Private (Student)
 */
router.get(
  '/transcript/download',
  protect,
  rbacMiddleware('Student'),
  downloadTranscript
);

module.exports = router;
