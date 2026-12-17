import api from './api';

export const checkClaimEligibility = (certificateId) => api.get(`/claims/eligibility/${certificateId}`);
export const getClaims = (params) => api.get('/claims', { params });
export const createClaim = (data) => api.post('/claims', data);
export const reviewClaim = (id, data) => api.patch(`/claims/${id}/review`, data);
export const processMockClaimPayout = (id) => api.patch(`/claims/${id}/pay`);
