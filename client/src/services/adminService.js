import api from './api';

export const getAdminStats = () => api.get('/admin/stats');
export const getAllUsers = (params) => api.get('/admin/users', { params });
export const toggleUserStatus = (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive });
