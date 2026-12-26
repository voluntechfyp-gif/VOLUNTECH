require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const app = require('../src/app');

module.exports = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }
    return app(req, res);
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVERLESS_INIT_ERROR',
        message: err.message || 'Backend initialization failed',
      },
    });
  }
};
