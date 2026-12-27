import { api } from './api';

export async function fetchHomeOverview() {
  const { data } = await api.get('/public/home');
  return data;
}

export async function fetchMatches(params = {}) {
  const { data } = await api.get('/public/matches', { params });
  return data;
}

export async function fetchMatchById(id) {
  const { data } = await api.get(`/public/matches/${id}`);
  return data;
}

export async function fetchTeams(params = {}) {
  const { data } = await api.get('/public/teams', { params });
  return data;
}

export async function fetchTeamById(id) {
  const { data } = await api.get(`/public/teams/${id}`);
  return data;
}

export async function fetchPlayerById(id) {
  const { data } = await api.get(`/public/players/${id}`);
  return data;
}

export async function fetchSeries() {
  const { data } = await api.get('/public/series');
  return data;
}
