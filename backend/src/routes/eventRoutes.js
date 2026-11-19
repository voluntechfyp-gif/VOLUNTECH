const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const {
  requireApprovedNGO,
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { exportEventRosterCsv } = require('../controllers/statsController');

const router = express.Router();

/**
 * @route   GET /api/v1/events
 * @desc    List events with cursor pagination, filters, and geo-search
 * @access  Public
 */
router.get('/', getEvents);

/**
 * @route   GET /api/v1/events/:id/roster.csv
 * @desc    Export event attendee roster as CSV (NGO owner, UniversityAdmin, SystemAdmin)
 * @access  Private (NGO, UniversityAdmin, SystemAdmin)
 */
router.get(
  '/:id/roster.csv',
  protect,
  rbacMiddleware('NGO', 'UniversityAdmin', 'SystemAdmin'),
  exportEventRosterCsv
);

/**
 * @route   GET /api/v1/events/:id
 * @desc    Get a single event by ID
 * @access  Public
 */
router.get('/:id', getEventById);

/**
 * @route   POST /api/v1/events
 * @desc    Create an event (NGO only, must be Approved)
 * @access  Private (NGO)
 */
router.post(
  '/',
  protect,
  rbacMiddleware('NGO'),
  requireApprovedNGO,
  createEvent
);

/**
 * @route   PATCH /api/v1/events/:id
 * @desc    Update an event (owner NGO only)
 * @access  Private (NGO)
 */
router.patch(
  '/:id',
  protect,
  rbacMiddleware('NGO'),
  requireApprovedNGO,
  updateEvent
);

/**
 * @route   DELETE /api/v1/events/:id
 * @desc    Cancel an event (owner NGO only)
 * @access  Private (NGO)
 */
router.delete(
  '/:id',
  protect,
  rbacMiddleware('NGO'),
  requireApprovedNGO,
  deleteEvent
);

module.exports = router;

