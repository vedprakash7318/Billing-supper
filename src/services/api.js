import axios from 'axios';

export const HOSTED_BACKEND_URL = 'https://billing-backend-xhih.onrender.com/api';

const envUrl = import.meta.env.VITE_API_URL;
const baseURL =
  envUrl && envUrl !== '/api'
    ? envUrl
    : import.meta.env.PROD
      ? HOSTED_BACKEND_URL
      : envUrl || '/api';

const api = axios.create({
  baseURL,
  timeout: 25000,
});

// Request interceptor to attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('saas_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('saas_token');
        localStorage.removeItem('saas_user');
        window.location.href = '/super-admin/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
