/**
 * Wraps an async route handler or middleware to catch any unhandled promise rejections
 * and forward them to Express's next(err) central error handler.
 *
 * @param {Function} fn - Async Express controller/middleware function
 * @returns {Function} Express middleware function
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;

