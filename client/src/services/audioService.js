import { http } from '../api/http';

export const audioService = {
  upload: (file, onUploadProgress) => {
    const form = new FormData();
    form.append('audio', file);
    return http.post('/audio/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress
    }).then((r) => r.data);
  },
  list: (params) => http.get('/audio', { params }).then((r) => r.data),
  get: (id) => http.get(`/audio/${id}`).then((r) => r.data),
  remove: (id) => http.delete(`/audio/${id}`),
  decrypt: (payload) => http.post('/audio/decrypt', payload, { responseType: 'blob' }).then((r) => r.data)
};
