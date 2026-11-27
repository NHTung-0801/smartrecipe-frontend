import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

const rawEnvUrl = import.meta.env.VITE_API_BASE_URL;
const isValidUrl = rawEnvUrl && !rawEnvUrl.includes('[SENSITIVE]') && rawEnvUrl.startsWith('http');

const API_BASE_URL = isValidUrl
  ? rawEnvUrl
  : (import.meta.env.PROD
    ? 'https://smartrecipe-backend.onrender.com/api/v1'
    : 'http://localhost:8080/api/v1');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
}

function isPublicPage(path) {
  return path === '/'
    || path === '/features'
    || path.startsWith('/recipes/')
    || path.startsWith('/users/');
}

function redirectToLogin() {
  if (!isPublicPage(window.location.pathname)) {
    const loginPath = window.location.pathname.startsWith('/admin')
      ? '/admin/login'
      : '/login';
    window.location.replace(loginPath);
  }
}

function clearExpiredSession() {
  useAuthStore.getState().logout();
  redirectToLogin();
}

function updateRequestToken(request, token) {
  request.headers = request.headers || {};
  request.headers.Authorization = `Bearer ${token}`;
}

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthError = error.response?.status === 401 || error.response?.status === 403;
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/login')
      || originalRequest?.url?.includes('/auth/refresh');

    if (!originalRequest || !isAuthError || originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    if (!localStorage.getItem('accessToken')) {
      if (useAuthStore.getState().isAuthenticated) {
        clearExpiredSession();
      }
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        updateRequestToken(originalRequest, token);
        return api(originalRequest);
      });
    }

    isRefreshing = true;
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token available');

      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
      const authData = data.data;
      useAuthStore.getState().updateTokens(
        {
          id: authData.id,
          username: authData.username,
          email: authData.email,
          role: authData.role,
        },
        authData.accessToken,
        authData.refreshToken
      );
      processQueue(null, authData.accessToken);
      updateRequestToken(originalRequest, authData.accessToken);
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError);
      clearExpiredSession();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
