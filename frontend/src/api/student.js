import api from './axios';

export const studentApi = {
  /**
   * Get authenticated student profile
   * @returns {Promise<{ success: boolean, data: object, message: string }>}
   */
  getProfile: async () => {
    return api.get('/students/profile');
  },

  /**
   * Update authenticated student profile fields
   * @param {object} payload - { department, city, skillTags, interests }
   * @returns {Promise<{ success: boolean, data: object, message: string }>}
   */
  updateProfile: async (payload) => {
    return api.patch('/students/profile', payload);
  },

  /**
   * Get active master skill tags
   * @param {object} params - Optional query { category }
   * @returns {Promise<{ success: boolean, data: Array<object>, message: string }>}
   */
  getSkillTags: async (params = {}) => {
    return api.get('/skill-tags', { params });
  },
};

export default studentApi;
