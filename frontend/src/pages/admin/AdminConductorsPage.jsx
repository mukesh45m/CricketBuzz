import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldCheck, UserCog, X } from 'lucide-react';
import { Alert, Badge, Button, Card, Spinner } from '../../components/ui';
import {
  approveConductor,
  fetchConductorDetails,
  fetchPendingConductors,
  rejectConductor,
} from '../../services/admin.service';

function formatDate(value) {
  if (!value) return 'Not available';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function AdminConductorsPage() {
  const [pending, setPending] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchPendingConductors({ page: 1, limit: 50 });
      setPending(payload.data || []);
      setSelected((current) =>
        current && payload.data?.some((item) => item.id === current.id)
          ? current
          : null
      );
    } catch (err) {
      setError(err.message || 'Unable to load pending applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  async function loadDetails(id) {
    setDetailsLoading(true);
    setActionError('');
    try {
      const payload = await fetchConductorDetails(id);
      setSelected(payload.data);
    } catch (err) {
      setActionError(err.message || 'Unable to load conductor details.');
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleApprove() {
    if (!selected) return;
    setActionLoading(true);
    setActionError('');
    try {
      await approveConductor(selected.id);
      setPending((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
    } catch (err) {
      setActionError(err.message || 'Unable to approve this application.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(e) {
    e.preventDefault();
    if (!selected) return;
    setActionLoading(true);
    setActionError('');
    try {
      await rejectConductor(selected.id, rejectionReason);
      setPending((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
      setRejecting(false);
      setRejectionReason('');
    } catch (err) {
      setActionError(err.message || 'Unable to reject this application.');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00E676]">
            Conductor Management
          </p>
          <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Approval Requests
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Review conductor profiles and grant or reject platform access.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPending}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#1E2B23] bg-[#0E1511] px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-[#00E676]/40 hover:text-[#00E676] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <div className="py-12 text-center">
          <Spinner label="Loading conductor applications..." />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Pending Requests</h2>
              <Badge tone="amber">{pending.length} pending</Badge>
            </div>

            {pending.length ? (
              pending.map((conductor) => (
                <button
                  key={conductor.id}
                  type="button"
                  onClick={() => loadDetails(conductor.id)}
                  className={`w-full rounded-2xl border p-5 text-left transition ${
                    selected?.id === conductor.id
                      ? 'border-[#00E676]/60 bg-[#00E676]/10'
                      : 'border-[#1E2B23] bg-[#0E1511] hover:border-[#00E676]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{conductor.name}</p>
                      <p className="mt-1 text-sm text-slate-400">{conductor.email}</p>
                      {conductor.organization && (
                        <p className="mt-2 text-xs text-[#00E676]">
                          {conductor.organization}
                        </p>
                      )}
                    </div>
                    <Badge tone="amber">Pending</Badge>
                  </div>
                  <p className="mt-4 text-xs text-slate-500">
                    Requested {formatDate(conductor.createdAt)}
                  </p>
                </button>
              ))
            ) : (
              <Card className="border border-[#1E2B23] bg-[#0E1511] p-8 text-center">
                <ShieldCheck className="mx-auto h-9 w-9 text-[#00E676]" />
                <h3 className="mt-3 font-bold text-white">No pending applications</h3>
                <p className="mt-1 text-sm text-slate-400">
                  New conductor requests will appear here.
                </p>
              </Card>
            )}
          </div>

          <Card className="h-fit border border-[#1E2B23] bg-[#0E1511] p-5">
            {detailsLoading ? (
              <div className="py-10 text-center">
                <Spinner label="Loading profile..." />
              </div>
            ) : selected ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#1E2B23] pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{selected.name}</h2>
                    <p className="text-sm text-slate-400">{selected.email}</p>
                  </div>
                  <Badge tone="amber">Pending</Badge>
                </div>

                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-500">Phone</dt>
                    <dd className="mt-1 text-slate-200">{selected.phone || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-500">
                      Organization
                    </dt>
                    <dd className="mt-1 text-slate-200">
                      {selected.organization || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-500">Bio</dt>
                    <dd className="mt-1 whitespace-pre-wrap text-slate-200">
                      {selected.bio || 'No bio provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-slate-500">
                      Application date
                    </dt>
                    <dd className="mt-1 text-slate-200">
                      {formatDate(selected.createdAt)}
                    </dd>
                  </div>
                </dl>

                {actionError && <Alert tone="error">{actionError}</Alert>}

                <div className="flex gap-2 border-t border-[#1E2B23] pt-4">
                  <Button
                    className="flex-1"
                    onClick={handleApprove}
                    disabled={actionLoading}
                  >
                    <Check className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setRejectionReason('');
                      setRejecting(true);
                    }}
                    disabled={actionLoading}
                  >
                    <X className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <UserCog className="mx-auto h-9 w-9 text-slate-500" />
                <p className="mt-3 font-semibold text-white">Select an application</p>
                <p className="mt-1 text-sm text-slate-400">
                  Profile details and review actions will appear here.
                </p>
              </div>
            )}
          </Card>
        </div>
      )}

      {rejecting && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-lg border border-[#1E2B23] bg-[#0E1511] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#1E2B23] pb-3">
              <h2 className="font-bold text-white">Reject Application</h2>
              <button
                type="button"
                onClick={() => setRejecting(false)}
                className="rounded p-1 text-slate-400 hover:text-white"
                aria-label="Close rejection dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReject} className="space-y-4">
              <p className="text-sm text-slate-400">
                Provide a clear reason for {selected.name}. This reason will be shown
                to the conductor.
              </p>
              {actionError && <Alert tone="error">{actionError}</Alert>}
              <div>
                <label
                  htmlFor="rejectionReason"
                  className="block text-xs font-medium text-slate-300"
                >
                  Rejection reason
                </label>
                <textarea
                  id="rejectionReason"
                  rows={4}
                  maxLength={300}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E2B23] bg-[#080B0B] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00E676]/60 focus:outline-none"
                  placeholder="Example: Please provide valid organization and tournament experience."
                  required
                />
                <p className="mt-1 text-xs text-slate-500">
                  Minimum 10 characters ({rejectionReason.length}/300)
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRejecting(false)}
                  disabled={actionLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={actionLoading || rejectionReason.trim().length < 10}
                >
                  {actionLoading ? 'Rejecting...' : 'Reject Application'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
