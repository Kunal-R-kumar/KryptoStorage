import axios from 'axios';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true
});

let csrfToken = '';

function emitToast(title, body, type = 'info') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kryptostorage-toast', { detail: { title, body, type } }));
  }
}

export async function ensureCsrfToken() {
  if (csrfToken) return csrfToken;
  const { data } = await http.get('/csrf-token');
  csrfToken = data.csrfToken;
  return csrfToken;
}

http.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase();
  if (method && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    config.headers['x-csrf-token'] = await ensureCsrfToken();
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toUpperCase();
    if (method && !['GET', 'HEAD', 'OPTIONS'].includes(method) && !response.config.url?.includes('/auth/refresh')) {
      const message = response.data?.message || response.data?.audio?.originalName || 'Action completed successfully.';
      emitToast('Success', message, 'success');
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true;
      await http.post('/auth/refresh');
      return http(original);
    }
    const message = error.response?.data?.message || error.message || 'Something went wrong.';
    const details = error.response?.data?.details;
    emitToast('Error', Array.isArray(details) && details[0]?.message ? details[0].message : message, 'error');
    return Promise.reject(error);
  }
);
