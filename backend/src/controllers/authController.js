const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

// Refresh token cookie configuration
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/**
 * Register a new user (Student or NGO)
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);

  // Set HTTP-only refresh token cookie
  res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
      profile: result.profile,
    },
    'User registered successfully.',
    201
  );
});

/**
 * User login
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);

  // Set HTTP-only refresh token cookie
  res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
    },
    'Login successful.',
    200
  );
});

/**
 * Refresh access token & rotate refresh cookie
 * POST /api/v1/auth/refresh
 */
const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const result = await authService.refresh(refreshToken);

  // Rotate refresh token cookie
  res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
    },
    'Token refreshed successfully.',
    200
  );
});

/**
 * Logout user & clear refresh cookie
 * POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies ? req.cookies.refreshToken : null;
  const userId = req.user ? req.user._id : null;

  await authService.logout(userId, refreshToken);

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });

  return sendSuccess(res, null, 'Logged out successfully.', 200);
});

/**
 * Get current authenticated user profile
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const data = await authService.getMe(req.user._id);

  return sendSuccess(res, data, 'User profile retrieved successfully.', 200);
});

/**
 * [TEMPORARY TEST ROUTE] Accessible only by Student role
 * GET /api/v1/auth/test/student-only
 */
const testStudentOnly = asyncHandler(async (req, res) => {
  return sendSuccess(
    res,
    {
      user: {
        id: req.user._id,
        name: req.user.name,
        role: req.user.role,
      },
    },
    '[TEMPORARY] Access granted: You are authorized as a Student.',
    200
  );
});

/**
 * [TEMPORARY TEST ROUTE] Accessible only by Admin roles (UniversityAdmin, SystemAdmin)
 * GET /api/v1/auth/test/admin-only
 */
const testAdminOnly = asyncHandler(async (req, res) => {
  return sendSuccess(
    res,
    {
      user: {
        id: req.user._id,
        name: req.user.name,
        role: req.user.role,
      },
    },
    '[TEMPORARY] Access granted: You are authorized as an Admin.',
    200
  );
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  testStudentOnly,
  testAdminOnly,
};
