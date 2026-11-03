/**
 * Custom application error class for operational errors.
 * Used to attach HTTP status codes and custom application error codes.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (400, 401, 403, 404, 409, 500, etc.)
   * @param {string} code - Machine-readable error code string (e.g., 'NOT_FOUND', 'VALIDATION_ERROR')
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_SERVER_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

