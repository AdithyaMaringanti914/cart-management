import axios from 'axios';

// API Gateway base URL on port 8080
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: Attach JWT token & correlation ID
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('freshcart_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Generate or preserve Correlation ID for distributed tracing
    if (!config.headers['X-Correlation-ID']) {
      config.headers['X-Correlation-ID'] = 'fc-client-' + Math.random().toString(36).substring(2, 10);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Graceful error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // If unauthorized, clean up expired token
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('freshcart_token');
        localStorage.removeItem('freshcart_user');
      }
    }
    return Promise.reject(error);
  }
);
