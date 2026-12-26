import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

/**
 * Primary Axios instance configured for VOLUNTECH Backend.
 * Uses withCredentials: true so that HttpOnly refresh cookies are automatically sent.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Flag & queue to prevent concurrent duplicate refresh calls
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Request Interceptor: Injects Bearer token from localStorage/memory if present.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Normalizes backend error envelopes ({ success: false, error: { code, message } })
 * so UI callers always receive a top-level message and code.
 */
function normalizeApiError(error, fallbackMessage) {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    return {
      ...data,
      message: data.message || data.error?.message || error.message || fallbackMessage,
      code: data.code || data.error?.code,
      statusCode: data.statusCode || error.response?.status,
    };
  }
  return {
    success: false,
    message: error?.message || fallbackMessage,
    statusCode: error?.response?.status || 500,
    errors: [],
  };
}

/**
 * Response Interceptor:
 * 1. Unwraps data or returns standard response envelope.
 * 2. On 401 TOKEN_EXPIRED or UNAUTHORIZED, automatically rotates token via POST /auth/refresh and retries queued requests.
 */
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Do not attempt to refresh if error originated from auth endpoints themselves
    if (
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/register')
    ) {
      return Promise.reject(normalizeApiError(error, 'Authentication request failed'));
    }

    // Check for 401 Unauthorized (Expired or Invalid access token)
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh endpoint - server reads HttpOnly cookie
        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = res.data?.data?.accessToken;

        if (newAccessToken) {
          localStorage.setItem('accessToken', newAccessToken);
          api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          // Notify AuthContext of token refresh
          window.dispatchEvent(
            new CustomEvent('voluntech:token_refreshed', { detail: { token: newAccessToken } })
          );

          processQueue(null, newAccessToken);
          return api(originalRequest);
        } else {
          throw new Error('No access token returned from refresh endpoint');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('voluntech_user');

        // Dispatch custom event so AuthContext can handle logout/redirect gracefully
        window.dispatchEvent(new CustomEvent('voluntech:unauthorized'));
        return Promise.reject(normalizeApiError(refreshErr, 'Session expired. Please sign in again.'));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeApiError(error, 'An unexpected network error occurred'));
  }
);

export default api;
