import api from './axios';

export const eventsApi = {
  /**
   * Create a new volunteering event (Approved NGO only)
   * @param {object} payload - Event schema payload with GeoJSON Point coordinates
   * @returns {Promise<{ success: boolean, data: object, message: string }>}
   */
  createEvent: async (payload) => {
    return api.post('/events', payload);
  },

  /**
   * List published or filtered events
   * @param {object} params - { cursor, limit, city, skillTag, lng, lat, radius, status }
   */
  getEvents: async (params = {}) => {
    return api.get('/events', { params });
  },

  /**
   * Retrieve single event details by ID
   * @param {string} eventId
   */
  getEventById: async (eventId) => {
    return api.get(`/events/${eventId}`);
  },

  /**
   * Update an existing event (Owner NGO only)
   * @param {string} eventId
   * @param {object} updates
   */
  updateEvent: async (eventId, updates) => {
    return api.patch(`/events/${eventId}`, updates);
  },

  /**
   * Cancel / soft-delete an event (Owner NGO only)
   * @param {string} eventId
   */
  cancelEvent: async (eventId) => {
    return api.delete(`/events/${eventId}`);
  },

  /**
   * Fetch master SkillTag taxonomy for skill requirements selector
   * @param {object} params - Optional { category }
   */
  getSkillTags: async (params = {}) => {
    return api.get('/skill-tags', { params });
  },

  /**
   * Fetch AI-ranked personalized event recommendations (Student only)
   * @param {object} params - Optional { limit }
   */
  getRecommendations: async (params = {}) => {
    return api.get('/recommendations', { params });
  },

  /**
   * Export attendee roster CSV for a specific event (NGO owner, UniversityAdmin, SystemAdmin)
   * @param {string} eventId
   * @returns {Promise<Blob>}
   */
  exportEventRosterCsv: async (eventId) => {
    return api.get(`/events/${encodeURIComponent(eventId)}/roster.csv`, {
      responseType: 'blob',
      headers: { Accept: 'text/csv' },
    });
  },
};

export default eventsApi;
