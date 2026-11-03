const express = require('express');
const { sendSuccess } = require('../utils/response');
const authRoutes = require('./authRoutes');
const modelTestRoutes = require('./modelTestRoutes');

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

// Development testing routes for schema validation in Postman
if (process.env.NODE_ENV !== 'production') {
  router.use('/test-models', modelTestRoutes);
}

module.exports = router;
