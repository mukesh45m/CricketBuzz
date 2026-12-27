import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  CalendarPlus,
  CheckCheck,
  Radio,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { TeamLogo } from '../../components/TeamLogo';
import { EmptyState } from '../../components/EmptyState';
import { Alert, Badge, Button, Card, Spinner, StatusDot } from '../../components/ui';
import {
  fetchConductorOverview,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/conductor.service';
import { formatMatchDate, MATCH_STATUS_META } from '../../utils/formatters';

function StatCard({ icon: Icon, label, value, accent = 'text-accent-500' }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <p className="mt-2 tabular-nums-score text-2xl font-bold text-white">{value}</p>
    </Card>
  );
}

export function ConductorDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchConductorOverview();
      setOverview(payload.data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleMarkRead(id) {
    try {
      await markNotificationRead(id);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              unreadNotifications: Math.max(0, prev.unreadNotifications - 1),
              recentNotifications: prev.recentNotifications.map((n) =>
                n.id === id ? { ...n, read: true } : n
              ),
            }
          : prev
      );
    } catch {
      // ignore transient click error
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              unreadNotifications: 0,
              recentNotifications: prev.recentNotifications.map((n) => ({ ...n, read: true })),
            }
          : prev
      );
    } catch {
      // ignore
    }
  }

  const approvalStatus = overview?.account?.approvalStatus;
  const isApproved =
    overview?.account?.role === 'super_admin' || approvalStatus === 'approved';
  const stats = overview?.stats || {
    totalTeams: 0,
    totalMatches: 0,
    liveMatches: 0,
    upcomingMatches: 0,
    completedMatches: 0,
  };

  return (
    <ConductorLayout
      title="Conductor Dashboard"
      subtitle="Isolated workspace for your teams, matches, and live scoring."
      actions={
        <Button variant="secondary" size="sm" onClick={loadOverview} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      {loading ? (
        <div className="py-12 text-center">
          <Spinner label="Loading your workspace..." />
        </div>
      ) : error ? (
        <Alert tone="error" title="Dashboard unavailable">
          {error}
        </Alert>
      ) : (
        <div className="space-y-6">
          {!isApproved && (
            <Alert
              tone={approvalStatus === 'pending' ? 'warning' : 'error'}
              title={
                approvalStatus === 'pending'
                  ? 'Account pending Super Admin approval'
                  : approvalStatus === 'rejected'
                    ? 'Conductor application rejected'
                    : 'Conductor account suspended'
              }
            >
              {overview.account.approvalNote ||
                (approvalStatus === 'pending'
                  ? 'You can review your profile and notifications now. Creating teams, scheduling matches, and live scoring unlock once approved by a Super Admin.'
                  : 'Please contact a platform administrator for assistance.')}
            </Alert>
          )}

          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard icon={Shield} label="My Teams" value={stats.totalTeams} />
            <StatCard icon={Trophy} label="Total Matches" value={stats.totalMatches} accent="text-sky-400" />
            <StatCard icon={Radio} label="Live / Paused" value={stats.liveMatches} accent="text-red-400" />
            <StatCard icon={CalendarClock} label="Upcoming" value={stats.upcomingMatches} accent="text-amber-400" />
            <StatCard icon={Trophy} label="Completed" value={stats.completedMatches} />
          </div>

          {/* Quick Actions */}
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Quick Actions</h2>
              <p className="text-xs text-slate-400">
                {isApproved
                  ? 'Manage your isolated teams and tournament fixtures.'
                  : 'Team and match actions are locked until your account is approved.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/conductor/teams">
                <Button variant="secondary" size="sm" disabled={!isApproved}>
                  <Shield className="h-3.5 w-3.5" />
                  Manage Teams
                </Button>
              </Link>
              <Link to="/conductor/matches">
                <Button size="sm" disabled={!isApproved}>
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Manage Matches
                </Button>
              </Link>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Matches */}
            <div className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Your Recent Matches</h2>
                <Link
                  to="/conductor/matches"
                  className="text-xs font-semibold text-accent-400 hover:text-accent-300"
                >
                  View all
                </Link>
              </div>

              {overview.recentMatches?.length ? (
                <div className="space-y-3">
                  {overview.recentMatches.map((match) => {
                    const meta = MATCH_STATUS_META[match.status] || MATCH_STATUS_META.upcoming;
                    return (
                      <Card key={match.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex -space-x-2">
                            <TeamLogo team={match.teamA} size="sm" />
                            <TeamLogo team={match.teamB} size="sm" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{match.title}</p>
                            <p className="truncate text-xs text-slate-400">
                              {match.format} • {match.venue} • {formatMatchDate(match.matchDate)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone={meta.tone}>
                            <StatusDot
                              color={
                                meta.tone === 'red'
                                  ? 'red'
                                  : meta.tone === 'amber'
                                    ? 'amber'
                                    : meta.tone === 'green'
                                      ? 'green'
                                      : 'slate'
                              }
                              pulse={meta.pulse}
                            />
                            {meta.label}
                          </Badge>
                          <Link to={`/matches/${match.id}`}>
                            <Button variant="ghost" size="sm">View</Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={CalendarPlus}
                  title="No matches yet"
                  description="Matches you create will appear here with quick access to live scoring."
                />
              )}
            </div>

            {/* Notifications */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Bell className="h-4 w-4 text-accent-500" />
                  Notifications
                  {overview.unreadNotifications > 0 && (
                    <Badge tone="green">{overview.unreadNotifications}</Badge>
                  )}
                </h2>
                {overview.unreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-400 hover:text-accent-300 cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {overview.recentNotifications?.length ? (
                <Card className="divide-y divide-navy-700 overflow-hidden">
                  {overview.recentNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3.5 transition-colors ${
                        notif.read ? 'bg-navy-800' : 'bg-accent-500/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-white">{notif.title}</p>
                        {!notif.read && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(notif.id)}
                            className="shrink-0 text-[10px] font-semibold text-accent-400 hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{notif.message}</p>
                    </div>
                  ))}
                </Card>
              ) : (
                <EmptyState
                  icon={Bell}
                  title="You're all caught up"
                  description="Approval updates and match alerts will appear here."
                />
              )}
            </div>
          </div>
        </div>
      )}
    </ConductorLayout>
  );
}
