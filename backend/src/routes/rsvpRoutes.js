const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const {
  applyToEvent,
  withdrawRSVP,
  respondToRSVP,
  getApplicants,
  getMyApplications,
} = require('../controllers/rsvpController');

const router = express.Router();

/**
 * @route   GET /api/v1/rsvp/my-applications
 * @desc    Get all RSVPs for the authenticated student
 * @access  Private (Student)
 */
router.get(
  '/my-applications',
  protect,
  rbacMiddleware('Student'),
  getMyApplications
);

/**
 * @route   POST /api/v1/rsvp/:eventId/apply
 * @desc    Student applies to an event (atomic capacity check)
 * @access  Private (Student)
 */
router.post(
  '/:eventId/apply',
  protect,
  rbacMiddleware('Student'),
  applyToEvent
);

/**
 * @route   DELETE /api/v1/rsvp/:eventId/withdraw
 * @desc    Student withdraws their RSVP
 * @access  Private (Student)
 */
router.delete(
  '/:eventId/withdraw',
  protect,
  rbacMiddleware('Student'),
  withdrawRSVP
);

/**
 * @route   GET /api/v1/rsvp/:eventId/applicants
 * @desc    List all applicants for an event (NGO owner)
 * @access  Private (NGO)
 */
router.get(
  '/:eventId/applicants',
  protect,
  rbacMiddleware('NGO'),
  getApplicants
);

/**
 * @route   PATCH /api/v1/rsvp/:eventId/respond/:rsvpId
 * @desc    NGO accepts or rejects an RSVP
 * @access  Private (NGO)
 */
router.patch(
  '/:eventId/respond/:rsvpId',
  protect,
  rbacMiddleware('NGO'),
  respondToRSVP
);

module.exports = router;

