import api from './axios';

export const adminApi = {
  /**
   * Fetch all pending NGOs awaiting verification
   */
  getPendingNgos: async () => {
    return api.get('/admin/ngo/pending');
  },

  /**
   * Approve NGO accreditation
   * @param {string} id - NGOProfile ID
   */
  approveNgo: async (id) => {
    return api.patch(`/admin/ngo/${id}/approve`);
  },

  /**
   * Reject NGO accreditation
   * @param {string} id - NGOProfile ID
   * @param {string} [reason] - Reason for rejection
   */
  rejectNgo: async (id, reason) => {
    return api.patch(`/admin/ngo/${id}/reject`, { reason });
  },

  /**
   * Fetch admin & university analytics
   * @param {object} [params] - Optional { university }
   */
  getAdminStats: async (params = {}) => {
    return api.get('/admin/stats', { params });
  },
};
