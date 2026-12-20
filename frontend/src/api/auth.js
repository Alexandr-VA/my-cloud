import api from './client';

export const register = (data) => api.post('/users/register/', data);
export const login = (data) => api.post('/users/login/', data);
export const logout = () => api.post('/users/logout/');