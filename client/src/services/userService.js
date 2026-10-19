import { http } from '../api/http';

export const userService = {
  update: (payload) => http.put('/users/me', payload).then((r) => r.data),
  search: (q) => http.get('/users/search', { params: { q } }).then((r) => r.data),
  openMysterySpell: (magicspell) => http.post('/users/me/mystery-spell/open', { magicspell }).then((r) => r.data),
  closeMysterySpell: (sessionId) => http.post('/users/me/mystery-spell/close', { sessionId }),
  adminStats: () => http.get('/admin/stats').then((r) => r.data)
};
