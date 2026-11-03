const jwt = require('jsonwebtoken');

/**
 * JWT Utility Helper
 * Manages access token and refresh token generation and verification.
 */

const getAccessSecret = () => {
  return (
    process.env.JWT_SECRET ||
    process.env.JWT_ACCESS_SECRET ||
    'voluntech_default_access_secret_do_not_use_in_prod'
  );
};

const getRefreshSecret = () => {
  return (
    process.env.JWT_REFRESH_SECRET ||
    'voluntech_default_refresh_secret_do_not_use_in_prod'
  );
};

/**
 * Sign an Access Token (default 1h)
 * @param {object} payload - Token payload (e.g. { id, role })
 * @returns {string} Signed JWT
 */
const signAccessToken = (payload) => {
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '1h';
  return jwt.sign(payload, getAccessSecret(), { expiresIn });
};

/**
 * Sign a Refresh Token (default 7d)
 * @param {object} payload - Token payload (e.g. { id })
 * @returns {string} Signed JWT
 */
const signRefreshToken = (payload) => {
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  return jwt.sign(payload, getRefreshSecret(), { expiresIn });
};

/**
 * Verify an Access Token
 * @param {string} token
 * @returns {object} Decoded token payload
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

/**
 * Verify a Refresh Token
 * @param {string} token
 * @returns {object} Decoded token payload
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};

