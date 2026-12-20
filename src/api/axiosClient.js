import axios from 'axios';
import { API_BASE_URL } from '../config';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT bearer token from localStorage to every outgoing request.
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ffx_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 responses globally by clearing auth session and redirecting to /login.
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('ffx_token');
      localStorage.removeItem('ffx_user');
      // Notify AuthContext and avoid redirect loops if already on /login.
      window.dispatchEvent(new CustomEvent('ffx:unauthorized'));
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
