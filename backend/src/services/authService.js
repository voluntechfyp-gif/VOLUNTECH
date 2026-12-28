const bcrypt = require('bcrypt');
const AppError = require('../utils/AppError');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwtHelper');
const {
  User,
  StudentProfile,
  NGOProfile,
  UniversityAdminProfile,
} = require('../models');

const BCRYPT_ROUNDS = 12;

/**
 * Register a new Student or NGO user with their matching profile
 * Rollbacks user creation if profile creation fails (atomicity guarantee)
 */
const register = async (userData) => {
  const { role, email, password, name } = userData;

  // 1. Role verification
  if (!['Student', 'NGO'].includes(role)) {
    throw new AppError(
      'Public registration only permits Student or NGO roles.',
      400,
      'INVALID_ROLE'
    );
  }

  // 2. Duplicate email check
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'DUPLICATE_EMAIL'
    );
  }

  // 3. Duplicate registration number check per role
  if (role === 'Student') {
    const existingStudent = await StudentProfile.findOne({
      registrationNumber: userData.registrationNumber.toUpperCase(),
    });
    if (existingStudent) {
      throw new AppError(
        'A student with this registration number already exists.',
        409,
        'DUPLICATE_REGISTRATION_NUMBER'
      );
    }
  } else if (role === 'NGO') {
    const existingNGO = await NGOProfile.findOne({
      registrationNumber: userData.registrationNumber,
    });
    if (existingNGO) {
      throw new AppError(
        'An NGO with this registration number already exists.',
        409,
        'DUPLICATE_REGISTRATION_NUMBER'
      );
    }
  }

  // 4. Hash password with bcrypt cost factor 12
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // 5. Create the User document
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });

  // 6. Create matching Profile - rollback user if profile creation fails
  let profile;
  try {
    if (role === 'Student') {
      profile = await StudentProfile.create({
        userId: user._id,
        universityName: userData.universityName,
        registrationNumber: userData.registrationNumber,
        department: userData.department,
        city: userData.city,
        skillTags: userData.skillTags || [],
        interests: userData.interests || [],
      });
    } else if (role === 'NGO') {
      profile = await NGOProfile.create({
        userId: user._id,
        organizationName: userData.organizationName,
        registrationNumber: userData.registrationNumber,
        city: userData.city,
        contactEmail: userData.contactEmail,
        website: userData.website || null,
        description: userData.description || '',
      });
    }
  } catch (profileError) {
    // Delete created user to guarantee no half-created accounts
    await User.findByIdAndDelete(user._id);
    throw profileError;
  }

  // 7. Generate tokens and store refresh token hash
  const accessToken = signAccessToken({ id: user._id, role: user.role });
  const refreshToken = signRefreshToken({ id: user._id });

  const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
  await User.findByIdAndUpdate(user._id, { refreshTokenHash });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
    },
    profile,
  };
};

/**
 * Login user, verify password, check active/suspended status, issue tokens
 */
const login = async (email, password) => {
  const genericAuthError = new AppError(
    'Invalid email or password.',
    401,
    'INVALID_CREDENTIALS'
  );

  // 1. Fetch user with passwordHash & refreshTokenHash selected
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw genericAuthError;
  }

  // 2. Verify password with bcrypt
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw genericAuthError;
  }

  // 3. Check account status (403)
  if (user.isSuspended) {
    throw new AppError(
      'Your account has been suspended. Please contact administration.',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is deactivated. Please contact administration.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  // 4. Issue access token (expires 1h) & refresh token (expires 7d)
  const accessToken = signAccessToken({ id: user._id, role: user.role });
  const refreshToken = signRefreshToken({ id: user._id });

  // 5. Store only the hash of the refresh token in User document
  const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
  user.refreshTokenHash = refreshTokenHash;
  await user.save();

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
    },
  };
};

/**
 * Verify refresh token, compare against stored hash, rotate refresh token
 */
const refresh = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError(
      'Refresh token is required.',
      401,
      'UNAUTHORIZED'
    );
  }

  // 1. Verify token signature and expiration
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new AppError(
      'Invalid or expired refresh token. Please log in again.',
      401,
      'INVALID_REFRESH_TOKEN'
    );
  }

  // 2. Fetch user with stored refresh token hash
  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new AppError(
      'Refresh token session not found or revoked. Please log in again.',
      401,
      'UNAUTHORIZED'
    );
  }

  // 3. Status checks
  if (user.isSuspended) {
    throw new AppError(
      'Your account has been suspended.',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is deactivated.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  // 4. Compare incoming token with stored hash
  const isMatch = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!isMatch) {
    throw new AppError(
      'Invalid or revoked refresh token. Please log in again.',
      401,
      'INVALID_REFRESH_TOKEN'
    );
  }

  // 5. Token rotation: issue new access token & new refresh token
  const newAccessToken = signAccessToken({ id: user._id, role: user.role });
  const newRefreshToken = signRefreshToken({ id: user._id });

  // Update stored hash
  user.refreshTokenHash = await bcrypt.hash(newRefreshToken, BCRYPT_ROUNDS);
  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
    },
  };
};

/**
 * Clear stored refresh token hash on logout
 */
const logout = async (userId, refreshToken) => {
  if (userId) {
    await User.findByIdAndUpdate(userId, { refreshTokenHash: null });
    return;
  }

  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      if (decoded && decoded.id) {
        await User.findByIdAndUpdate(decoded.id, { refreshTokenHash: null });
      }
    } catch (e) {
      // Ignored: Token may be expired or invalid
    }
  }
};

/**
 * Retrieve current user along with their matching role profile
 */
const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  let profile = null;
  if (user.role === 'Student') {
    profile = await StudentProfile.findOne({ userId });
  } else if (user.role === 'NGO') {
    profile = await NGOProfile.findOne({ userId });
  } else if (user.role === 'UniversityAdmin') {
    profile = await UniversityAdminProfile.findOne({ userId });
  }

  return {
    user,
    profile,
  };
};

const DEFAULT_GOOGLE_CLIENT_ID =
  '889242886212-7ramscbqd0s9siabpa9qnuiqu2ag3i9q.apps.googleusercontent.com';

/**
 * Verifies a Google ID token (credential) or OAuth2 access token with Google
 * and returns normalized { email, name }.
 */
const verifyGoogleToken = async ({ credential, accessToken }) => {
  const expectedClientId = process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;

  if (credential) {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!res.ok) {
      throw new AppError('Invalid or expired Google credential.', 401, 'GOOGLE_AUTH_FAILED');
    }
    const info = await res.json();
    const isVerified = info.email_verified === true || info.email_verified === 'true';
    if (info.aud !== expectedClientId || !isVerified || !info.email) {
      throw new AppError('Google account verification failed.', 401, 'GOOGLE_AUTH_FAILED');
    }
    return {
      email: String(info.email).trim().toLowerCase(),
      name: String(info.name || info.given_name || '').trim(),
    };
  }

  if (accessToken) {
    const tokenRes = await fetch(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
    );
    if (!tokenRes.ok) {
      throw new AppError('Invalid or expired Google access token.', 401, 'GOOGLE_AUTH_FAILED');
    }
    const tokenInfo = await tokenRes.json();
    const isVerified = tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
    if (tokenInfo.aud !== expectedClientId || !isVerified) {
      throw new AppError('Google token audience or email verification failed.', 401, 'GOOGLE_AUTH_FAILED');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!profileRes.ok) {
      throw new AppError('Failed to fetch Google user profile.', 401, 'GOOGLE_AUTH_FAILED');
    }
    const profile = await profileRes.json();
    if (!profile.email) {
      throw new AppError('Google account did not provide an email address.', 401, 'GOOGLE_AUTH_FAILED');
    }
    return {
      email: String(profile.email).trim().toLowerCase(),
      name: String(profile.name || profile.given_name || '').trim(),
    };
  }

  throw new AppError('Google token is required.', 400, 'VALIDATION_ERROR');
};

/**
 * Login existing user via verified Google account, or prompt new users to register
 */
const loginWithGoogle = async ({ credential, accessToken }) => {
  const googleProfile = await verifyGoogleToken({ credential, accessToken });

  const user = await User.findOne({ email: googleProfile.email }).select('+refreshTokenHash');
  if (!user) {
    return {
      needsRegistration: true,
      googleProfile,
    };
  }

  if (user.isSuspended) {
    throw new AppError(
      'Your account has been suspended. Please contact administration.',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is deactivated. Please contact administration.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const jwtAccessToken = signAccessToken({ id: user._id, role: user.role });
  const refreshToken = signRefreshToken({ id: user._id });

  user.refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
  await user.save();

  return {
    needsRegistration: false,
    accessToken: jwtAccessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
    },
  };
};

module.exports = {
  register,
  login,
  loginWithGoogle,
  refresh,
  logout,
  getMe,
};

