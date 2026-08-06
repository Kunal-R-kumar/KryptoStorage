import { http } from '../api/http';

export const shareService = {
  create: (payload) => http.post('/share', payload).then((r) => r.data),
  received: () => http.get('/share/received').then((r) => r.data),
  sent: () => http.get('/share/sent').then((r) => r.data),
  updatePermission: (id, permission) => http.patch(`/share/${id}`, { permission }).then((r) => r.data),
  applyPermissionToAudio: (audioId, permission) => http.patch(`/share/audio/${audioId}/permission`, { permission }).then((r) => r.data),
  stopSharingAudio: (audioId) => http.delete(`/share/audio/${audioId}`).then((r) => r.data),
  remove: (id, scope = 'me') => http.delete(`/share/${id}`, { params: { scope } })
};
