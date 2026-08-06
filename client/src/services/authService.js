import { http } from '../api/http';

export const authService = {
  register: (payload) => http.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => http.post('/auth/login', payload).then((r) => r.data),
  logout: () => http.post('/auth/logout'),
  logoutAll: () => http.post('/auth/logout-all'),
  me: () => http.get('/users/me').then((r) => r.data),
  forgotPassword: (email) => http.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => http.post('/auth/reset-password', payload).then((r) => r.data),
  changePassword: (payload) => http.post('/auth/change-password', payload).then((r) => r.data),
  deleteAccount: () => http.delete('/auth/account')
};
