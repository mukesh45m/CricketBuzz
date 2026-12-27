import { api } from './api';

export async function fetchConductorOverview() {
  const { data } = await api.get('/conductor/overview');
  return data;
}

export async function fetchConductorNotifications(params = {}) {
  const { data } = await api.get('/conductor/notifications', { params });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/conductor/notifications/${id}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/conductor/notifications/read-all');
  return data;
}
