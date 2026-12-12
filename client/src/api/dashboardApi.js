import apiClient from './client';

export const getDashboard = (recentLimit = 20, config = {}) =>
  apiClient.get('/dashboard/me', {
    ...config,
    params: { ...config.params, recentLimit },
  }).then(({ data }) => data);
