import axios from 'axios';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

const ACCESS_TOKEN_KEY = 'kryptostorage.accessToken';
const REFRESH_TOKEN_KEY = 'kryptostorage.refreshToken';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setAuthTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function emitToast(title, body, type = 'info') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kryptostorage-toast', { detail: { title, body, type } }));
  }
}

http.interceptors.request.use((config) => {
  const accessToken = getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toUpperCase();
    if (
      method &&
      !['GET', 'HEAD', 'OPTIONS'].includes(method) &&
      !response.config.url?.includes('/auth/refresh') &&
      !response.config.url?.includes('/mystery-spell/')
    ) {
      const message = response.data?.message || response.data?.audio?.originalName || 'Action completed successfully.';
      emitToast('Success', message, 'success');
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/') &&
      !original.url?.includes('/mystery-spell/')
    ) {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearAuthTokens();
        return Promise.reject(error);
      }
      original._retry = true;
      const { data } = await http.post('/auth/refresh', { refreshToken });
      setAuthTokens(data);
      if (data.mysterySessionClosed) {
        window.dispatchEvent(new Event('kryptostorage-mystery-spell-closed'));
      }
      return http(original);
    }
    const message = error.response?.data?.message || error.message || 'Something went wrong.';
    const details = error.response?.data?.details;
    if (!original.url?.includes('/mystery-spell/')) {
      emitToast('Error', Array.isArray(details) && details[0]?.message ? details[0].message : message, 'error');
    }
    return Promise.reject(error);
  }
);
