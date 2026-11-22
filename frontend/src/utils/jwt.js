/**
 * JWT Utility Helpers
 * Decodes and inspects JSON Web Tokens in the browser without third-party dependencies.
 */

/**
 * Decodes base64url encoded string
 */
function base64UrlDecode(str) {
  let output = str.replace(/-/g, '+').replace(/_/g, '/');
  switch (output.length % 4) {
    case 0:
      break;
    case 2:
      output += '==';
      break;
    case 3:
      output += '=';
      break;
    default:
      throw new Error('Illegal base64url string!');
  }
  return decodeURIComponent(
    atob(output)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
}

/**
 * Decodes a JWT payload safely
 * @param {string} token - Raw JWT string
 * @returns {object|null} Decoded payload or null if invalid
 */
export function decodeJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const payload = base64UrlDecode(parts[1]);
    return JSON.parse(payload);
  } catch (err) {
    console.warn('Failed to parse JWT payload:', err);
    return null;
  }
}

/**
 * Checks whether a JWT is expired
 * @param {string} token - Raw JWT string
 * @param {number} bufferSeconds - Safety threshold before expiration (default 60s)
 * @returns {boolean} True if token is expired or invalid
 */
export function isTokenExpired(token, bufferSeconds = 60) {
  const decoded = decodeJwt(token);
  if (!decoded || !decoded.exp) return true;

  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp <= currentTime + bufferSeconds;
}

/**
 * Returns remaining seconds of token validity
 * @param {string} token
 * @returns {number} Remaining seconds, or 0 if expired/invalid
 */
export function getTokenRemainingSeconds(token) {
  const decoded = decodeJwt(token);
  if (!decoded || !decoded.exp) return 0;

  const currentTime = Math.floor(Date.now() / 1000);
  return Math.max(0, decoded.exp - currentTime);
}
