const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const Otp = require('../models/Otp');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { sendEmail } = require('../utils/emailHelper');
const { logAction } = require('../services/auditLogger');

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
 * Google Sign-In
 * POST /api/v1/auth/google
 */
const googleLogin = asyncHandler(async (req, res) => {
  const { credential, accessToken } = req.body;
  const result = await authService.loginWithGoogle({ credential, accessToken });

  if (result.needsRegistration) {
    return sendSuccess(
      res,
      {
        needsRegistration: true,
        googleProfile: result.googleProfile,
      },
      'Google account verified. Please complete registration.',
      200
    );
  }

  res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendSuccess(
    res,
    {
      needsRegistration: false,
      accessToken: result.accessToken,
      user: result.user,
    },
    'Google login successful.',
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

/**
 * Request password recovery OTP (15-min expiry)
 * POST /api/v1/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new AppError('Email address is required.', 400, 'VALIDATION_ERROR');

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  // Prevent user enumeration: always return generic success message
  if (!user) {
    return sendSuccess(res, null, 'If an account exists with this email, an OTP has been sent.');
  }

  // Generate 6-digit OTP
  const plainOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;
  const otpHash = await bcrypt.hash(plainOtp, saltRounds);
  const expiryMin = parseInt(process.env.OTP_EXPIRY_MIN, 10) || 15;
  const expiresAt = new Date(Date.now() + expiryMin * 60 * 1000);

  // Invalidate previous OTPs
  await Otp.updateMany({ userId: user._id, used: false }, { used: true });

  await Otp.create({
    userId: user._id,
    otpHash,
    expiresAt,
  });

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #2b6cb0;">Password Reset Request</h2>
      <p>Hello <strong>${user.name}</strong>,</p>
      <p>We received a request to reset your VolunTech account password. Use the following 6-digit One-Time Password (OTP):</p>
      <div style="text-align: center; margin: 25px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1a365d; background: #edf2f7; padding: 10px 20px; border-radius: 6px;">${plainOtp}</span>
      </div>
      <p>This OTP will expire in <strong>${expiryMin} minutes</strong>.</p>
      <p style="color: #718096; font-size: 12px;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;

  await sendEmail({
    to: user.email,
    subject: 'VolunTech Password Reset OTP',
    html: emailHtml,
  }).catch(() => {});

  return sendSuccess(res, null, 'If an account exists with this email, an OTP has been sent.');
});

/**
 * Reset password using OTP
 * POST /api/v1/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    throw new AppError('Email, OTP, and newPassword are required.', 400, 'VALIDATION_ERROR');
  }

  if (newPassword.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400, 'WEAK_PASSWORD');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  const activeOtp = await Otp.findOne({
    userId: user._id,
    used: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!activeOtp) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  const isOtpValid = await activeOtp.verify(otp);
  if (!isOtpValid) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_OTP');
  }

  // Mark OTP used
  activeOtp.used = true;
  await activeOtp.save();

  // Hash new password
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;
  user.passwordHash = await bcrypt.hash(newPassword, saltRounds);
  user.refreshTokenHash = null; // Invalidate all sessions
  await user.save();

  await logAction(
    {
      userId: user._id,
      action: 'PASSWORD_RESET_SUCCESS',
      collection: 'User',
      documentId: user._id,
    },
    req
  );

  return sendSuccess(res, null, 'Password reset successfully. Please log in with your new password.');
});

/**
 * Toggle user suspension
 * PATCH /api/v1/admin/users/:id/suspend
 */
const suspendUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isSuspended, reason } = req.body;

  const user = await User.findById(id);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  const before = { isSuspended: user.isSuspended };
  user.isSuspended = isSuspended !== undefined ? isSuspended : !user.isSuspended;
  if (user.isSuspended) {
    user.refreshTokenHash = null; // kick user out
  }
  await user.save();

  await logAction(
    {
      userId: req.user.id,
      action: user.isSuspended ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED',
      collection: 'User',
      documentId: user._id,
      before,
      after: { isSuspended: user.isSuspended, reason: reason || 'Admin action' },
    },
    req
  );

  return sendSuccess(
    res,
    { id: user._id, name: user.name, email: user.email, isSuspended: user.isSuspended },
    `User has been ${user.isSuspended ? 'suspended' : 'reactivated'}.`
  );
});

module.exports = {
  register,
  login,
  googleLogin,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  suspendUser,
  testStudentOnly,
  testAdminOnly,
};
