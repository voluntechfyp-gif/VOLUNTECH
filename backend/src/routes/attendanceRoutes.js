const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { attendanceLimiter } = require('../middleware/rateLimiter');
const {
  generateQR,
  checkIn,
  checkOut,
  manualOverride,
  getLiveCount,
} = require('../controllers/attendanceController');

const router = express.Router();

/**
 * @route   GET /api/v1/attendance/qr-generate/:eventId
 * @desc    Generate rotating TOTP QR code for event (NGO owner)
 * @access  Private (NGO)
 */
router.get(
  '/qr-generate/:eventId',
  attendanceLimiter,
  protect,
  rbacMiddleware('NGO'),
  generateQR
);

/**
 * @route   POST /api/v1/attendance/check-in/:eventId
 * @desc    Student checks in with TOTP token + GPS coordinates (50m geofence, accuracy <= 20m)
 * @access  Private (Student)
 */
router.post(
  '/check-in/:eventId',
  attendanceLimiter,
  protect,
  rbacMiddleware('Student'),
  checkIn
);

/**
 * @route   POST /api/v1/attendance/check-out/:eventId
 * @desc    Student checks out with TOTP token + GPS coordinates (50m geofence, accuracy <= 20m)
 * @access  Private (Student)
 */
router.post(
  '/check-out/:eventId',
  attendanceLimiter,
  protect,
  rbacMiddleware('Student'),
  checkOut
);

/**
 * @route   POST /api/v1/attendance/manual-override
 * @route   POST /api/v1/attendance/manual-override/:eventId
 * @desc    NGO / Admin manual attendance override with audit trail
 * @access  Private (NGO, UniversityAdmin, SystemAdmin)
 */
router.post(
  '/manual-override',
  protect,
  rbacMiddleware('NGO', 'UniversityAdmin', 'SystemAdmin'),
  manualOverride
);

router.post(
  '/manual-override/:eventId',
  protect,
  rbacMiddleware('NGO', 'UniversityAdmin', 'SystemAdmin'),
  manualOverride
);

/**
 * @route   GET /api/v1/attendance/live/:eventId
 * @desc    Get live attendance count
 * @access  Public
 */
router.get('/live/:eventId', getLiveCount);

module.exports = router;
