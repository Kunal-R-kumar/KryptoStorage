import { http } from '../api/http';

export const audioService = {
  upload: (files, onUploadProgress) => {
    const form = new FormData();
    const uploadFiles = Array.isArray(files) ? files : [files];
    uploadFiles.forEach((file) => form.append('audio', file));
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
