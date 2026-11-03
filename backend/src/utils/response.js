/**
 * Response Utility Helpers
 * Enforces standardized API response envelopes across the entire application.
 *
 * Success envelope:
 * {
 *   "success": true,
 *   "data": { ... },
 *   "message": "..."
 * }
 *
 * Failure envelope:
 * {
 *   "success": false,
 *   "error": {
 *     "code": "SOME_CODE",
 *     "message": "..."
 *   }
 * }
 */

/**
 * Send a standardized success response
 * @param {import('express').Response} res - Express response object
 * @param {object|array|null} data - Payload to return in the data field
 * @param {string} message - Human-readable success message
 * @param {number} statusCode - HTTP status code (defaults to 200)
 */
const sendSuccess = (res, data = null, message = 'Operation successful', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
};

/**
 * Send a standardized error response
 * @param {import('express').Response} res - Express response object
 * @param {string} message - Human-readable error message
 * @param {number} statusCode - HTTP status code (defaults to 500)
 * @param {string} code - Machine-readable error code (defaults to 'INTERNAL_SERVER_ERROR')
 */
const sendError = (res, message = 'Internal Server Error', statusCode = 500, code = 'INTERNAL_SERVER_ERROR') => {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
};

module.exports = {
  sendSuccess,
  sendError,
};

