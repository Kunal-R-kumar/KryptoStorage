import { clearAuthTokens, http, setAuthTokens } from '../api/http';

function withStoredTokens(request) {
  return request.then((r) => {
    setAuthTokens(r.data);
    return r.data;
  });
}

export const authService = {
  register: (payload) => withStoredTokens(http.post('/auth/register', payload)),
  login: (payload) => withStoredTokens(http.post('/auth/login', payload)),
  logout: () => http.post('/auth/logout').finally(clearAuthTokens),
  logoutAll: () => http.post('/auth/logout-all').finally(clearAuthTokens),
  me: () => http.get('/users/me').then((r) => r.data),
  forgotPassword: (email) => http.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => http.post('/auth/reset-password', payload).then((r) => r.data),
  changePassword: (payload) => http.post('/auth/change-password', payload).then((r) => {
    clearAuthTokens();
    return r.data;
  }),
  deleteAccount: () => http.delete('/auth/account').finally(clearAuthTokens)
};
