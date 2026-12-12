import apiClient from './client';

export const browseListings = (params, config = {}) =>
  apiClient.get('/listings', { ...config, params }).then(({ data }) => data);

export const getListing = (id, config = {}) =>
  apiClient.get(`/listings/${id}`, config).then(({ data }) => data);

export const createListing = (details) =>
  apiClient.post('/listings', details).then(({ data }) => data);

export const updateListing = (id, details) =>
  apiClient.patch(`/listings/${id}`, details).then(({ data }) => data);

export const deleteListing = (id) =>
  apiClient.delete(`/listings/${id}`).then(({ data }) => data);
