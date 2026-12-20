import api from './client';

export const fetchUsers = () => api.get('/users/');
export const deleteUser = (id) => api.delete(`/users/${id}/`);
export const updateUser = (id, data) => api.patch(`/users/${id}/`, data);