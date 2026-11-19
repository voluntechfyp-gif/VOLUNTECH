const express = require('express');
const { sendSuccess } = require('../utils/response');
const authRoutes = require('./authRoutes');
const modelTestRoutes = require('./modelTestRoutes');
const adminRoutes = require('./adminRoutes');
const skillTagRoutes = require('./skillTagRoutes');
const studentRoutes = require('./studentRoutes');
const eventRoutes = require('./eventRoutes');
const rsvpRoutes = require('./rsvpRoutes');
const attendanceRoutes = require('./attendanceRoutes');
const recommendationRoutes = require('./recommendationRoutes');
const universityRoutes = require('./universityRoutes');
const portfolioRoutes = require('./portfolioRoutes');
const ngoRoutes = require('./ngoRoutes');

const router = express.Router();

/**
 * @route   GET /api/v1/health
 * @desc    Health check endpoint to verify server status and uptime
 * @access  Public
 */
router.get('/health', (req, res) => {
  const healthData = {
    status: 'UP',
    uptime: `${Math.floor(process.uptime())} seconds`,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  };

  return sendSuccess(res, healthData, 'Server is healthy and running smoothly');
});

// Authentication routes
router.use('/auth', authRoutes);

// Admin routes (NGO review + skill-tags management)
router.use('/admin', adminRoutes);

// Public skill-tags listing
router.use('/skill-tags', skillTagRoutes);

// Student profile management
router.use('/students', studentRoutes);

// Events CRUD (public GET, NGO POST/PATCH/DELETE)
router.use('/events', eventRoutes);

// RSVP / applicant management
router.use('/rsvp', rsvpRoutes);

// Attendance (QR check-in/out, live count)
router.use('/attendance', attendanceRoutes);

// AI Recommendation Feed (Student only)
router.use('/recommendations', recommendationRoutes);

// University Admin Approvals & Disputes
router.use('/university', universityRoutes);

// Student Portfolio, Signed Transcripts & Public Verification
router.use('/portfolio', portfolioRoutes);

// NGO Management & Dashboard Stats
router.use('/ngo', ngoRoutes);

// Development testing routes for schema validation in Postman
if (process.env.NODE_ENV !== 'production') {
  router.use('/test-models', modelTestRoutes);
}

module.exports = router;
