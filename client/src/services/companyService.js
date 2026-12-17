import api from './api';

export const getMyCompanyProfile = () => api.get('/companies/me');
export const upsertMyCompanyProfile = (data) => api.put('/companies/me', data);
export const uploadCompanyDocument = (formData) =>
  api.post('/companies/me/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
export const getAllCompanies = (params) => api.get('/companies', { params });
export const reviewCompanyApproval = (id, data) => api.patch(`/companies/${id}/approval`, data);
