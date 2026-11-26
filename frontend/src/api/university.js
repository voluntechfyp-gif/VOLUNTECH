import api from './axios';

export const universityApi = {
  /**
   * Fetch attendance logs awaiting or processed by university approval
   * @param {object} params - { department, status, page, limit, university }
   */
  getApprovals: async (params = {}) => {
    return api.get('/university/approvals', { params });
  },

  /**
   * Batch approve pending attendance records via updateMany & evaluate milestone badges
   * @param {string[]} attendanceIds
   */
  batchApprove: async (attendanceIds = []) => {
    return api.patch('/university/batch-approve', { attendanceIds });
  },

  /**
   * Flag an attendance record as Disputed with a mandatory audit reason
   * @param {string} attendanceId
   * @param {string} reason
   */
  disputeAttendance: async (attendanceId, reason) => {
    return api.patch(`/university/dispute/${attendanceId}`, { reason });
  },
};

export default universityApi;
