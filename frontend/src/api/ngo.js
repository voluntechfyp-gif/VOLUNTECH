import api from './axios';

export const ngoApi = {
  /**
   * Upload official NGO registration certificate/document
   * @param {File} file - The PDF, PNG, or JPG file
   * @param {Function} [onUploadProgress] - Progress callback function
   */
  uploadRegistrationDocument: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('document', file);

    return api.post('/ngo/upload-doc', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onUploadProgress(percentCompleted);
        }
      },
    });
  },

  /**
   * Fetch authenticated NGO dashboard metrics
   */
  getDashboardStats: async () => {
    return api.get('/ngo/dashboard/stats');
  },
};
