import api from './axios';

export const authApi = {
  /**
   * User login with email & password
   */
  login: async (email, password) => {
    return api.post('/auth/login', { email, password });
  },

  /**
   * Google Sign-In verification (credential ID token or OAuth2 accessToken)
   */
  googleLogin: async (payload) => {
    return api.post('/auth/google', payload);
  },

  /**
   * Register a new Student or NGO
   */
  register: async (userData) => {
    return api.post('/auth/register', userData);
  },

  /**
   * Logout current session & clear refresh cookie
   */
  logout: async () => {
    return api.post('/auth/logout');
  },

  /**
   * Fetch current authenticated user and profile
   */
  getMe: async () => {
    return api.get('/auth/me');
  },

  /**
   * Request password recovery OTP to email
   */
  forgotPassword: async (email) => {
    return api.post('/auth/forgot-password', { email });
  },

  /**
   * Reset password with OTP
   */
  resetPassword: async (email, otp, newPassword) => {
    return api.post('/auth/reset-password', { email, otp, newPassword });
  },

  /**
   * Rotate session tokens
   */
  refresh: async () => {
    return api.post('/auth/refresh');
  },
};
