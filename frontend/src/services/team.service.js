import { api } from './api';

export async function fetchMyTeams(params = {}) {
  const { data } = await api.get('/teams', { params });
  return data;
}

export async function fetchMyTeamById(id) {
  const { data } = await api.get(`/teams/${id}`);
  return data;
}

export async function createTeam(payload) {
  const { data } = await api.post('/teams', payload);
  return data;
}

export async function updateTeam(id, payload) {
  const { data } = await api.patch(`/teams/${id}`, payload);
  return data;
}

export async function deleteTeam(id) {
  const { data } = await api.delete(`/teams/${id}`);
  return data;
}

export async function uploadTeamLogo(id, file) {
  const formData = new FormData();
  formData.append('logo', file);
  const { data } = await api.post(`/teams/${id}/logo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function addPlayerToTeam(teamId, payload) {
  const { data } = await api.post(`/teams/${teamId}/players`, payload);
  return data;
}

export async function updateTeamPlayer(teamId, playerId, payload) {
  const { data } = await api.patch(`/teams/${teamId}/players/${playerId}`, payload);
  return data;
}

export async function removePlayerFromTeam(teamId, playerId) {
  const { data } = await api.delete(`/teams/${teamId}/players/${playerId}`);
  return data;
}
