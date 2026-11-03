const AppError = require('../utils/AppError');
const { sendError } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * 404 Not Found Middleware
 * Catch-all for any requested routes that do not match existing endpoints.
 */
const notFoundHandler = (req, res, next) => {
  next(new AppError(`Endpoint not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
};

/**
 * Central Error Handling Middleware
 * Intercepts all errors thrown or passed via next(err).
 * Normalizes different error types into consistent AppError responses.
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.name = err.name;
  error.stack = err.stack;

  // Set default status and code if not already an AppError
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected server error occurred';

  // 1. Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid format for field: ${err.path}`;
  }

  // 2. Mongoose Duplicate Key Error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const fields = Object.keys(err.keyValue || {}).join(', ');
    message = `Duplicate value entered for field: ${fields || 'unique property'}. Please use another value.`;
  }

  // 3. Mongoose Schema Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const errorMessages = Object.values(err.errors || {}).map((e) => e.message);
    message = errorMessages.length > 0 ? errorMessages.join(', ') : 'Database validation failed';
  }

  // 4. JWT Verification Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token. Please log in again.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired. Please refresh your session.';
  }

  // 5. Express-validator or custom AppError instances preserve their own statusCode & code
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  }

  // Log error based on severity
  if (statusCode >= 500) {
    logger.error(`[${req.method} ${req.originalUrl}] 500 Internal Error: ${err.message}`, {
      stack: err.stack,
      ip: req.ip,
    });
  } else {
    logger.warn(`[${req.method} ${req.originalUrl}] ${statusCode} - ${code}: ${message}`);
  }

  return sendError(res, message, statusCode, code);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};

