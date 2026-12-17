import api from './api';

export const getScrapRequests = (params) => api.get('/scrap-requests', { params });
export const getScrapRequestById = (id) => api.get(`/scrap-requests/${id}`);
export const createScrapRequest = (data) => api.post('/scrap-requests', data);
export const cancelScrapRequest = (id) => api.patch(`/scrap-requests/${id}/cancel`);
