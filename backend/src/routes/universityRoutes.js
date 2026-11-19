const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const {
  getPendingApprovals,
  batchApprove,
  disputeAttendance,
} = require('../controllers/universityController');

const router = express.Router();

// Enforce authentication & UniversityAdmin / SystemAdmin authorization
router.use(protect);
router.use(rbacMiddleware('UniversityAdmin', 'SystemAdmin'));

/**
 * @route   GET /api/v1/university/approvals
 * @desc    Fetch pending attendance approvals for university
 */
router.get('/approvals', getPendingApprovals);

/**
 * @route   PATCH /api/v1/university/batch-approve
 * @desc    Batch approve attendance records with updateMany & award badges
 */
router.patch('/batch-approve', batchApprove);

/**
 * @route   PATCH /api/v1/university/dispute/:id
 * @desc    Flag attendance as Disputed with audit trail
 */
router.patch('/dispute/:id', disputeAttendance);

module.exports = router;
