import api from './axios';

export const rsvpApi = {
  /**
   * Student submits an RSVP application for an event (atomic capacity check on server)
   * @param {string} eventId
   */
  applyToEvent: async (eventId) => {
    return api.post(`/rsvp/${eventId}/apply`);
  },

  /**
   * Student withdraws/cancels their RSVP from an event
   * @param {string} eventId
   */
  withdrawRsvp: async (eventId) => {
    return api.delete(`/rsvp/${eventId}/withdraw`);
  },

  /**
   * Fetch all RSVPs belonging to the authenticated student
   */
  getMyApplications: async () => {
    return api.get('/rsvp/my-applications');
  },

  /**
   * Fetch all applicants for a given event (Owner NGO only)
   * @param {string} eventId
   * @param {object} params - Optional { status }
   */
  getApplicants: async (eventId, params = {}) => {
    return api.get(`/rsvp/${eventId}/applicants`, { params });
  },

  /**
   * Accept or reject a student RSVP application (Owner NGO only)
   * @param {string} eventId
   * @param {string} rsvpId
   * @param {'Accepted' | 'Rejected'} status
   */
  respondToApplicant: async (eventId, rsvpId, status) => {
    return api.patch(`/rsvp/${eventId}/respond/${rsvpId}`, { status });
  },
};

export default rsvpApi;
