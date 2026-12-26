// Load environment variables before any other imports
require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocketIO } = require('./config/socketio');
const { startReminderCronJob } = require('./services/reminderService');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas then start Express server
const startServer = async () => {
  try {
    await connectDB();

    // Create HTTP server from Express app (needed for Socket.io)
    const server = http.createServer(app);

    // Initialize Socket.io on the HTTP server
    initSocketIO(server, app);

    // Initialize 24h event reminder cron service
    startReminderCronJob(app);

    server.listen(PORT, () => {
      logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      logger.info(`Health check available at http://localhost:${PORT}/api/v1/health`);
      logger.info(`Socket.io listening on port ${PORT}`);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
      logger.error(`UNHANDLED REJECTION! Shutting down... ${err.name}: ${err.message}`);
      if (err.stack) logger.error(err.stack);
      server.close(() => {
        process.exit(1);
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (err) => {
      logger.error(`UNCAUGHT EXCEPTION! Shutting down... ${err.name}: ${err.message}`);
      if (err.stack) logger.error(err.stack);
      process.exit(1);
    });

    // Graceful shutdown on SIGTERM
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        logger.info('Process terminated.');
      });
    });
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;
