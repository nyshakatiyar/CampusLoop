import apiClient from './client';

export const getMyRequests = (params, config = {}) =>
  apiClient.get('/requests/mine', { ...config, params }).then(({ data }) => data);

export const createExchangeRequest = (listingId, details) =>
  apiClient.post(`/listings/${listingId}/requests`, details).then(({ data }) => data);

export const acceptExchangeRequest = (id) =>
  apiClient.patch(`/requests/${id}/accept`).then(({ data }) => data);

export const rejectExchangeRequest = (id) =>
  apiClient.patch(`/requests/${id}/reject`).then(({ data }) => data);

export const cancelExchangeRequest = (id) =>
  apiClient.patch(`/requests/${id}/cancel`).then(({ data }) => data);

export const completeExchangeRequest = (id) =>
  apiClient.patch(`/requests/${id}/complete`).then(({ data }) => data);
