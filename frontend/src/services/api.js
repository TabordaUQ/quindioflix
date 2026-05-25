import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token JWT a cada petición
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('qf_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar respuestas fallidas (e.g. token expirado / no autorizado)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // 401: No autorizado o token expirado -> redirigir al login
      if (error.response.status === 401 || error.response.status === 403) {
        // Solo redirigir si no estamos ya en la pantalla de login
        if (!window.location.pathname.includes('/login')) {
          localStorage.removeItem('qf_token');
          localStorage.removeItem('qf_user');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
