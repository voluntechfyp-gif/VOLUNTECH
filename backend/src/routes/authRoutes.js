const express = require('express');
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new Student or NGO account
 * @access  Public
 */
router.post('/register', authLimiter, validateRegister, authController.register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user & get tokens
 * @access  Public
 */
router.post('/login', authLimiter, validateLogin, authController.login);

/**
 * @route   POST /api/v1/auth/google
 * @desc    Verify Google OAuth token and sign in or prompt registration
 * @access  Public
 */
router.post('/google', authLimiter, authController.googleLogin);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Request password reset OTP (15-min expiry)
 * @access  Public
 */
router.post('/forgot-password', authLimiter, authController.forgotPassword);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password with OTP
 * @access  Public
 */
router.post('/reset-password', authLimiter, authController.resetPassword);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Rotate refresh token and issue new access token
 * @access  Public (via HTTP-only cookie)
 */
router.post('/refresh', authController.refresh);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Clear refresh cookie and remove stored refresh hash
 * @access  Public
 */
router.post('/logout', authController.logout);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get authenticated user info and profile
 * @access  Private (Bearer token)
 */
router.get('/me', protect, authController.getMe);

/**
 * @route   GET /api/v1/auth/test/student-only
 * @desc    [TEMPORARY] Test route to verify Student RBAC access in Postman
 * @access  Private (Student only)
 */
router.get(
  '/test/student-only',
  protect,
  rbacMiddleware('Student'),
  authController.testStudentOnly
);

/**
 * @route   GET /api/v1/auth/test/admin-only
 * @desc    [TEMPORARY] Test route to verify Admin RBAC access in Postman
 * @access  Private (UniversityAdmin, SystemAdmin only)
 */
router.get(
  '/test/admin-only',
  protect,
  rbacMiddleware('UniversityAdmin', 'SystemAdmin'),
  authController.testAdminOnly
);

module.exports = router;
