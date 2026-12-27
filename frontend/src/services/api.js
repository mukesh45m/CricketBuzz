import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = error.response?.data?.error;
    const normalized = new Error(
      apiError?.message || error.message || 'An unexpected network error occurred.'
    );
    normalized.status = error.response?.status || 0;
    normalized.code = apiError?.code || 'NETWORK_ERROR';
    normalized.details = apiError?.details || null;
    return Promise.reject(normalized);
  }
);

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}
