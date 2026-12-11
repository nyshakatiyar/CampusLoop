
import apiClient from './client';

export const registerRequest = (details) =>
  apiClient.post('/auth/register', details, { skipSessionExpiry: true });

export const loginRequest = (details) =>
  apiClient.post('/auth/login', details, { skipSessionExpiry: true });

export const currentUserRequest = () =>
  apiClient.get('/auth/me', { skipSessionExpiry: true });
