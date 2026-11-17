const AppError = require('../utils/AppError');

/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts access to endpoints based on user roles.
 * Must be executed after authMiddleware (protect) so that req.user is populated.
 *
 * @param {...string} allowedRoles - List of authorized roles (e.g. 'Student', 'UniversityAdmin', 'SystemAdmin')
 * @returns {Function} Express middleware function
 */
const rbacMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    // Ensure user has already been authenticated
    if (!req.user) {
      return next(
        new AppError(
          'Authentication required prior to permission verification.',
          401,
          'UNAUTHORIZED'
        )
      );
    }

    // Check if user's role is included in allowedRoles
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden: Access denied. Role '${req.user.role}' is not authorized to access this resource.`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
};

module.exports = rbacMiddleware;

