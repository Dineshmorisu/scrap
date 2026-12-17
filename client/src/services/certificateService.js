import api from './api';

export const getCertificates = (params) => api.get('/certificates', { params });
export const getCertificateById = (id) => api.get(`/certificates/${id}`);
