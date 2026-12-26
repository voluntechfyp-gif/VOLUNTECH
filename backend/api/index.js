require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const app = require('../src/app');

module.exports = async (req, res) => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }
  return app(req, res);
};
