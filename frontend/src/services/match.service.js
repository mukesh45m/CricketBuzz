import { api } from './api';

export async function fetchMyMatches(params = {}) {
  const { data } = await api.get('/matches', { params });
  return data;
}

export async function fetchMyMatchById(id) {
  const { data } = await api.get(`/matches/${id}`);
  return data;
}

export async function createMatch(payload) {
  const { data } = await api.post('/matches', payload);
  return data;
}

export async function updateMatch(id, payload) {
  const { data } = await api.patch(`/matches/${id}`, payload);
  return data;
}

export async function savePlayingXI(id, payload) {
  const { data } = await api.put(`/matches/${id}/playing-xi`, payload);
  return data;
}

export async function conductToss(id, payload) {
  const { data } = await api.post(`/matches/${id}/toss`, payload);
  return data;
}

export async function startMatch(id, payload = {}) {
  const { data } = await api.post(`/matches/${id}/start`, payload);
  return data;
}

export async function pauseMatch(id, payload = {}) {
  const { data } = await api.post(`/matches/${id}/pause`, payload);
  return data;
}

export async function resumeMatch(id) {
  const { data } = await api.post(`/matches/${id}/resume`);
  return data;
}

export async function completeMatch(id, payload) {
  const { data } = await api.post(`/matches/${id}/complete`, payload);
  return data;
}

export async function cancelMatch(id, payload = {}) {
  const { data } = await api.post(`/matches/${id}/cancel`, payload);
  return data;
}
