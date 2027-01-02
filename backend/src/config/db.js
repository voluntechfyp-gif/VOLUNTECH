const mongoose = require('mongoose');
const logger = require('../utils/logger');
const { ensureDefaultUcpAdmin } = require('../utils/ensureUcpAdmin');

/**
 * Connect to MongoDB Atlas or local MongoDB instance.
 * Exits process with failure code 1 if connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    const errMsg = 'Database connection failed: MONGODB_URI environment variable is not defined.';
    logger.error(errMsg);
    if (process.env.VERCEL) throw new Error(errMsg);
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    logger.info(`MongoDB Connected successfully: Host: ${conn.connection.host} | Database: ${conn.connection.name}`);
    await ensureDefaultUcpAdmin();
  } catch (error) {
    logger.error(`MongoDB connection error: ${error.message}`);
    if (process.env.VERCEL) throw error;
    process.exit(1);
  }
};

// Monitor connection events
mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB connection disconnected.');
});

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB connection runtime error: ${err.message}`);
});

module.exports = connectDB;

