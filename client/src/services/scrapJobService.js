import api from './api';

export const getScrapJobs = (params) => api.get('/jobs', { params });
export const getScrapJobById = (id) => api.get(`/jobs/${id}`);
export const advanceJobStage = (id, data) => api.patch(`/jobs/${id}/stage`, data);
