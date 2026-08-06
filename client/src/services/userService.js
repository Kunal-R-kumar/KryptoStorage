import { http } from '../api/http';

export const userService = {
  update: (payload) => http.put('/users/me', payload).then((r) => r.data),
  search: (q) => http.get('/users/search', { params: { q } }).then((r) => r.data),
  adminStats: () => http.get('/admin/stats').then((r) => r.data)
};
