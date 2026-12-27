import { api } from './api';

export async function fetchAdminDashboardStats() {
  const { data } = await api.get('/admin/dashboard/stats');
  return data;
}

export async function fetchPendingConductors(params = {}) {
  const { data } = await api.get('/admin/conductors/pending', { params });
  return data;
}

export async function fetchConductorDetails(id) {
  const { data } = await api.get(`/admin/conductors/${id}`);
  return data;
}

export async function approveConductor(id) {
  const { data } = await api.patch(`/admin/conductors/${id}/approve`);
  return data;
}

export async function rejectConductor(id, reason) {
  const { data } = await api.patch(`/admin/conductors/${id}/reject`, { reason });
  return data;
}

export async function fetchAdminUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data;
}

export async function fetchAdminUserDetails(id) {
  const { data } = await api.get(`/admin/users/${id}`);
  return data;
}

export async function updateAdminUserStatus(id, isActive) {
  const { data } = await api.patch(`/admin/users/${id}/status`, {
    isActive,
  });
  return data;
}
