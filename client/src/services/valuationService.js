import api from './api';

export const getValuationRules = () => api.get('/valuations/rules');
export const upsertValuationRule = (vehicleType, data) => api.put(`/valuations/rules/${vehicleType}`, data);
export const calculateValuation = (data) => api.post('/valuations/calculate', data);
