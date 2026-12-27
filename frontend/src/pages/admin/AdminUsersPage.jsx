import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  fetchAdminUsers,
  fetchAdminUserDetails,
  updateAdminUserStatus,
} from '../../services/admin.service';

const INITIAL_META = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 1,
};

function formatDate(value) {
  if (!value) return 'Never';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(INITIAL_META);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [page, setPage] = useState(1);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetchAdminUsers({
        page,
        limit: 15,
        search,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
      });
      setUsers(response.data || []);
      setMeta(response.meta || INITIAL_META);
    } catch (err) {
      setError(err.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search, role, status]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 300);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function handleStatusChange(user) {
    const nextStatus = !user.isActive;
    const action = nextStatus ? 'unblock' : 'block';
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}'s account?`)) return;

    try {
      setActionId(user.id);
      setError('');
      await updateAdminUserStatus(user.id, nextStatus);
      await loadUsers();
      if (selectedUser?.id === user.id) {
        const response = await fetchAdminUserDetails(user.id);
        setSelectedUser(response.data);
      }
    } catch (err) {
      setError(err.message || `Unable to ${action} this account.`);
    } finally {
      setActionId('');
    }
  }

  async function handleViewDetails(user) {
    if (selectedUser?.id === user.id) {
      setSelectedUser(null);
      return;
    }
    try {
      setDetailsLoading(true);
      const response = await fetchAdminUserDetails(user.id);
      setSelectedUser(response.data);
    } catch (err) {
      setError(err.message || 'Unable to load user details.');
    } finally {
      setDetailsLoading(false);
    }
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#00E676]">
            Super Admin
          </p>
          <h1 className="text-2xl font-black text-white sm:text-3xl">User Management</h1>
          <p className="mt-2 text-sm text-slate-400">
            View, search and manage CricketBuzz platform accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#1E2B23] bg-[#0E1511] px-4 py-2.5 text-sm font-semibold text-slate-300 hover:border-[#00E676]/40 hover:text-[#00E676] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="rounded-2xl border border-[#1E2B23] bg-[#0E1511] p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#00E676]/10 p-3">
            <Users className="h-5 w-5 text-[#00E676]" />
          </div>
          <div>
            <p className="text-sm text-slate-400">Total matching users</p>
            <p className="text-2xl font-black text-white">
              {loading ? '...' : meta.total.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      <section className="grid gap-3 rounded-2xl border border-[#1E2B23] bg-[#0E1511] p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(event) => changeFilter(setSearch, event.target.value)}
            placeholder="Search name or email..."
            className="w-full rounded-xl border border-[#26352B] bg-[#080B0B] py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-[#00E676]/60"
          />
        </div>
        <select
          value={role}
          onChange={(event) => changeFilter(setRole, event.target.value)}
          className="rounded-xl border border-[#26352B] bg-[#080B0B] px-3 py-3 text-sm text-slate-300 outline-none focus:border-[#00E676]/60"
        >
          <option value="">All Roles</option>
          <option value="viewer">Viewer</option>
          <option value="conductor">Conductor</option>
        </select>
        <select
          value={status}
          onChange={(event) => changeFilter(setStatus, event.target.value)}
          className="rounded-xl border border-[#26352B] bg-[#080B0B] px-3 py-3 text-sm text-slate-300 outline-none focus:border-[#00E676]/60"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {selectedUser && (
        <section className="rounded-2xl border border-[#00E676]/20 bg-[#0E1511] p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-white">User Details</h2>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label="Close user details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {detailsLoading ? (
            <p className="mt-4 text-sm text-slate-400">Loading details...</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Name" value={selectedUser.name} />
              <Detail label="Email" value={selectedUser.email} breakAll />
              <Detail label="Role" value={selectedUser.role} capitalize />
              <Detail label="Phone" value={selectedUser.phone || 'Not provided'} />
              <Detail label="Organization" value={selectedUser.organization || 'Not provided'} />
              <Detail label="Account Created" value={formatDate(selectedUser.createdAt)} />
              <Detail label="Last Login" value={formatDate(selectedUser.lastLoginAt)} />
              <Detail
                label="Account Status"
                value={selectedUser.isActive ? 'Active' : 'Blocked'}
                color={selectedUser.isActive ? 'text-[#00E676]' : 'text-red-400'}
              />
              <Detail label="Approval Status" value={selectedUser.approvalStatus} capitalize />
            </div>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#1E2B23] bg-[#0E1511]">
        <div className="flex items-center justify-between border-b border-[#1E2B23] p-5">
          <h2 className="font-bold text-white">Registered Users</h2>
          <span className="text-xs text-slate-500">
            Page {meta.page} of {meta.totalPages}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[#121A17] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">User</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Joined</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2B23]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center text-sm text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center text-sm text-slate-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-white">{user.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-[#00E676]/10 px-2.5 py-1 text-xs font-semibold capitalize text-[#00E676]">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          user.isActive ? 'text-[#00E676]' : 'text-red-400'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            user.isActive ? 'bg-[#00E676]' : 'bg-red-400'
                          }`}
                        />
                        {user.isActive ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-400">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="View details"
                          onClick={() => handleViewDetails(user)}
                          className="rounded-lg border border-[#26352B] p-2 text-slate-400 hover:border-[#00E676]/40 hover:text-[#00E676]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={actionId === user.id}
                          onClick={() => handleStatusChange(user)}
                          title={user.isActive ? 'Block user' : 'Unblock user'}
                          className={`rounded-lg border p-2 disabled:opacity-50 ${
                            user.isActive
                              ? 'border-red-500/20 text-red-400 hover:bg-red-500/10'
                              : 'border-[#00E676]/20 text-[#00E676] hover:bg-[#00E676]/10'
                          }`}
                        >
                          {user.isActive ? (
                            <Ban className="h-4 w-4" />
                          ) : (
                            <CheckCircle className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#1E2B23] p-4">
          <p className="text-xs text-slate-500">
            {meta.total === 0
              ? 'No records'
              : `${(meta.page - 1) * meta.limit + 1}-${Math.min(
                  meta.page * meta.limit,
                  meta.total
                )} of ${meta.total} users`}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-[#26352B] p-2 text-slate-300 hover:border-[#00E676]/40 disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-[#26352B] p-2 text-slate-300 hover:border-[#00E676]/40 disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Detail({ label, value, breakAll = false, capitalize = false, color = 'text-white' }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-1 ${color} ${breakAll ? 'break-all' : ''} ${
          capitalize ? 'capitalize' : ''
        }`}
      >
        {value}
      </p>
    </div>
  );
}
