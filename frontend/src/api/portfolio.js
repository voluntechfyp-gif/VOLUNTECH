import api from './axios';

export const portfolioApi = {
  /**
   * Downloads the student's cryptographically signed official PDF transcript
   * via authenticated Bearer JWT request.
   * @returns {Promise<Blob>} PDF binary Blob
   */
  downloadTranscriptPdf: async () => {
    return api.get('/portfolio/transcript/download', {
      responseType: 'blob',
      headers: {
        Accept: 'application/pdf',
      },
    });
  },

  /**
   * Publicly verifies a signed volunteer transcript by Tracking UUID
   * @param {string} trackingId
   * @returns {Promise<{ success: boolean, data: { isValid: boolean, status: string, transcript: object } }>}
   */
  verifyTranscript: async (trackingId) => {
    return api.get(`/portfolio/verify/${encodeURIComponent(String(trackingId || '').trim())}`);
  },
};

export default portfolioApi;
