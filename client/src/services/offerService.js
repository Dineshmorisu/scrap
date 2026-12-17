import api from './api';

export const getMyCompanyOffers = (params) => api.get('/offers/my', { params });
export const getOffersForRequest = (requestId) => api.get(`/offers/request/${requestId}`);
export const submitOffer = (data) => api.post('/offers', data);
export const acceptOffer = (offerId) => api.patch(`/offers/${offerId}/accept`);
export const withdrawOffer = (offerId) => api.patch(`/offers/${offerId}/withdraw`);
