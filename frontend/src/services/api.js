import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

export const ASSET_BASE_URL =
  import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:5001';

export const getImageUrl = (imgPath) => {
  if (!imgPath) return '';
  if (
    imgPath.startsWith('http://') ||
    imgPath.startsWith('https://') ||
    imgPath.startsWith('data:')
  ) {
    return imgPath;
  }
  const normalized = imgPath.startsWith('/') ? imgPath : `/${imgPath}`;
  return `${ASSET_BASE_URL}${normalized}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Attach JWT token automatically on every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('darshanease_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Broadcast an auth-expired event on 401 responses when a token was present
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('darshanease_token')) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        localStorage.removeItem('darshanease_token');
        window.dispatchEvent(new Event('darshanease:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export default api;
