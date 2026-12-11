import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'campusloop_token';
export const USER_STORAGE_KEY = 'campusloop_user';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.apiMessage = 'Unable to reach CampusLoop. Check your connection and try again.';
      return Promise.reject(error);
    }

    if (error.response.status === 401 && !error.config?.skipSessionExpiry) {
      window.dispatchEvent(new CustomEvent('campusloop:session-expired'));
    }

    error.apiMessage =
      error.response.data?.message || 'Something went wrong. Please try again.';
    error.fieldErrors = error.response.data?.errors || [];
    return Promise.reject(error);
  },
);

export const getApiError = (error) => ({
  message: error?.apiMessage || 'Something went wrong. Please try again.',
  fieldErrors: error?.fieldErrors || [],
});

export default apiClient;
