import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const USER_STORAGE_KEY = 'pawconnect_user';

const PUBLIC_AUTH_URLS = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/me',
];

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor: normalize errors and handle 401 session expiry via cookie auth
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const requestUrl = error.config?.url || '';
    const isPublicAuthCall = PUBLIC_AUTH_URLS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !isPublicAuthCall) {
      const hadSession = Boolean(localStorage.getItem(USER_STORAGE_KEY));
      localStorage.removeItem(USER_STORAGE_KEY);
      if (hadSession) {
        window.dispatchEvent(new CustomEvent('pawconnect:unauthorized'));
      }
    }

    const normalizedMessage =
      payload?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : error.message === 'Network Error'
        ? 'Unable to connect to PawConnect server. Please check your connection.'
        : 'An unexpected error occurred.');

    const normalizedError = {
      status: status || 0,
      message: normalizedMessage,
      errors: payload?.errors || null,
      raw: error,
    };

    return Promise.reject(normalizedError);
  }
);

export default api;
