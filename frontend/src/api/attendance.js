import api from './axios';

export const attendanceApi = {
  /**
   * Generate or fetch current 30s rotating TOTP QR code for an event (NGO owner)
   * @param {string} eventId
   * @returns {Promise<{ success: boolean, data: { eventId, eventTitle, qrCode, token, expiresInSeconds } }>}
   */
  generateQr: async (eventId) => {
    return api.get(`/attendance/qr-generate/${eventId}`);
  },

  /**
   * Get real-time attendance metrics for an event
   * @param {string} eventId
   */
  getLiveCount: async (eventId) => {
    return api.get(`/attendance/live/${eventId}`);
  },

  /**
   * Student checks in using TOTP token + GPS coordinates
   * @param {string} eventId
   * @param {object} payload - { token, latitude, longitude, accuracy }
   */
  checkIn: async (eventId, payload) => {
    return api.post(`/attendance/check-in/${eventId}`, payload);
  },

  /**
   * Student checks out using TOTP token + GPS coordinates
   * @param {string} eventId
   * @param {object} payload - { token, latitude, longitude, accuracy }
   */
  checkOut: async (eventId, payload) => {
    return api.post(`/attendance/check-out/${eventId}`, payload);
  },

  /**
   * NGO / Admin manually records student attendance with audit reason
   * @param {string} eventId
   * @param {object} payload - { studentId, action, verifiedHours, reason }
   */
  manualOverride: async (eventId, payload) => {
    return api.post(`/attendance/manual-override/${eventId}`, payload);
  },
};

export default attendanceApi;
