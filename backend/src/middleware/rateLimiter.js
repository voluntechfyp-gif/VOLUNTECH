const rateLimit = require('express-rate-limit');

/**
 * Standard error response envelope handler for rate limit violations.
 */
const rateLimitHandler = (message, code = 'TOO_MANY_REQUESTS') => (req, res) => {
  return res.status(429).json({
    success: false,
    error: {
      code,
      message,
    },
  });
};

/**
 * Rate limiter for sensitive authentication endpoints (Login, Register, Forgot Password).
 * Limits to 15 requests per 15 minutes per IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
    'AUTH_RATE_LIMIT_EXCEEDED'
  ),
});

/**
 * Rate limiter for rapid attendance check-in/out and QR generation scans.
 * Limits to 45 requests per 15 minutes per IP.
 */
const attendanceLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    'Too many attendance scan requests. Please wait a few moments before trying again.',
    'ATTENDANCE_RATE_LIMIT_EXCEEDED'
  ),
});

/**
 * General global API rate limiter.
 * Protects against DDoS and scrapers.
 * Limits to 300 requests per 15 minutes.
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    'Too many requests sent to the API. Please slow down and try again later.',
    'RATE_LIMIT_EXCEEDED'
  ),
});

module.exports = {
  authLimiter,
  attendanceLimiter,
  apiLimiter,
};
