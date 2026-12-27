import { api } from './api';

export async function fetchScoringState(matchId) {
  const { data } = await api.get(`/matches/${matchId}/scoring/state`);
  return data;
}

export async function updateActivePlayers(matchId, payload) {
  const { data } = await api.patch(`/matches/${matchId}/scoring/players`, payload);
  return data;
}

export async function recordDelivery(matchId, payload) {
  const { data } = await api.post(`/matches/${matchId}/scoring/delivery`, payload);
  return data;
}

export async function undoLastDelivery(matchId) {
  const { data } = await api.post(`/matches/${matchId}/scoring/undo`);
  return data;
}

export async function startSecondInnings(matchId, payload = {}) {
  const { data } = await api.post(`/matches/${matchId}/scoring/start-second-innings`, payload);
  return data;
}

export async function postManualCommentary(matchId, payload) {
  const { data } = await api.post(`/matches/${matchId}/scoring/commentary`, payload);
  return data;
}
