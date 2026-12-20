import api from './client';

export const fetchFiles = (ownerId) =>
  api.get('/files/', { params: ownerId ? { owner: ownerId } : {} });

export const uploadFile = (file, comment, ownerId) => {
  const form = new FormData();
  form.append('file', file);
  form.append('comment', comment || '');
  const url = ownerId ? `/files/?owner=${ownerId}` : '/files/';
  return api.post(url, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deleteFile = (id) => api.delete(`/files/${id}/`);

export const updateFile = (id, data) => api.patch(`/files/${id}/`, data);

export const downloadFileUrl = (id) => `/api/files/${id}/download/`;

export const getPublicLink = (id) => api.get(`/files/${id}/link/`);

export const downloadFile = (id) => {
  return api.get(`/files/${id}/download/`, {
    responseType: 'blob', // Важно: получаем файл как бинарные данные
  });
};