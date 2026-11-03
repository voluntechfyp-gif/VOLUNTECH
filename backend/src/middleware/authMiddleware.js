const { verifyAccessToken } = require('../utils/jwtHelper');
const AppError = require('../utils/AppError');
const { User } = require('../models');

/**
 * Authentication Middleware
 * Reads Authorization: Bearer <token>, verifies JWT, loads user,
 * rejects if not found (401), inactive (403), or suspended (403),
 * and attaches req.user.
 */
const protect = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(
        new AppError('Authentication required. Missing Bearer token.', 401, 'UNAUTHORIZED')
      );
    }

    // Verify token payload
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(
          new AppError('Your token has expired. Please refresh your session.', 401, 'TOKEN_EXPIRED')
        );
      }
      return next(
        new AppError('Invalid authentication token. Please log in again.', 401, 'INVALID_TOKEN')
      );
    }

    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(
        new AppError('The account belonging to this token no longer exists.', 401, 'UNAUTHORIZED')
      );
    }

    // Check if user is suspended or deactivated (403)
    if (user.isSuspended) {
      return next(
        new AppError('Your account has been suspended. Please contact administration.', 403, 'ACCOUNT_SUSPENDED')
      );
    }

    if (!user.isActive) {
      return next(
        new AppError('Your account is deactivated. Please contact administration.', 403, 'ACCOUNT_INACTIVE')
      );
    }

    // Attach authenticated user to request
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  protect,
  authMiddleware: protect,
};
