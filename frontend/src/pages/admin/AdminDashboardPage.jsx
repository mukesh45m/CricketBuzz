
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  Trophy,
  Flag,
  Activity,
  ArrowUpRight,
  Clock3,
  RefreshCw,
  Radio,
  UserCheck,
  AlertCircle,
} from 'lucide-react';

import { Card, Badge } from '../../components/ui';
import { fetchAdminDashboardStats } from '../../services/admin.service';

const QUICK_LINKS = [
  {
    title: 'Conductor Approvals',
    description: 'Review and approve conductor applications.',
    path: '/admin/conductors',
    icon: ShieldCheck,
  },
  {
    title: 'Manage Users',
    description: 'View and manage registered users.',
    path: '/admin/users',
    icon: Users,
  },
  {
    title: 'Manage Matches',
    description: 'Monitor matches across the platform.',
    path: '/admin/matches',
    icon: Trophy,
  },
  {
    title: 'Manage Teams',
    description: 'View teams registered on CricketBuzz.',
    path: '/admin/teams',
    icon: Flag,
  },
];

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    try {
      setError('');
      setLoading(true);

      const response = await fetchAdminDashboardStats();
      setStats(response.data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers,
      description: 'Registered platform users',
      icon: Users,
    },
    {
      label: 'Conductors',
      value: stats?.totalConductors,
      description: 'All conductor accounts',
      icon: ShieldCheck,
    },
    {
      label: 'Pending Approvals',
      value: stats?.pendingApprovals,
      description: 'Waiting for admin review',
      icon: UserCheck,
    },
    {
      label: 'Total Matches',
      value: stats?.totalMatches,
      description: 'All platform matches',
      icon: Trophy,
    },
    {
      label: 'Live Matches',
      value: stats?.liveMatches,
      description: 'Live and paused matches',
      icon: Radio,
    },
    {
      label: 'Total Teams',
      value: stats?.totalTeams,
      description: 'Active registered teams',
      icon: Flag,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#00E676]">
            Super Admin
          </p>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor and manage your CricketBuzz platform.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge tone="green">
            <Activity className="h-3 w-3" />
            Admin Workspace
          </Badge>

          <button
            type="button"
            onClick={loadStats}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#1E2B23] bg-[#0E1511] px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-[#00E676]/40 hover:text-[#00E676] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <p className="text-sm text-red-300">{error}</p>
          </div>

          <button
            type="button"
            onClick={loadStats}
            className="text-sm font-bold text-red-300 hover:text-white"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <Card
              key={stat.label}
              className="border border-[#1E2B23] bg-[#0E1511] p-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-400">
                    {stat.label}
                  </p>

                  <p className="mt-3 text-3xl font-black tabular-nums text-white">
                    {loading ? '...' : (stat.value ?? '—').toLocaleString?.() ?? stat.value ?? '—'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#00E676]/10 p-3">
                  <Icon className="h-5 w-5 text-[#00E676]" />
                </div>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                {stat.description}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Quick Management */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Quick Management
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Access important administration sections.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className="group flex items-center gap-4 rounded-2xl border border-[#1E2B23] bg-[#0E1511] p-5 transition hover:border-[#00E676]/40 hover:bg-[#121A17]"
              >
                <div className="rounded-xl bg-[#00E676]/10 p-3">
                  <Icon className="h-5 w-5 text-[#00E676]" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    {item.description}
                  </p>
                </div>

                <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-500 transition group-hover:text-[#00E676]" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* System Status */}
      <section className="rounded-2xl border border-[#1E2B23] bg-[#0E1511] p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <Clock3 className="h-5 w-5 text-[#00E676]" />
          <h2 className="font-bold text-white">System Status</h2>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-400">
          {error
            ? 'Dashboard statistics could not be retrieved. Check the backend connection and try again.'
            : loading
              ? 'Connecting to the CricketBuzz administration API...'
              : 'Dashboard statistics are successfully connected to the backend.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone={error ? 'amber' : loading ? 'amber' : 'green'}>
            {error ? 'Statistics API error' : loading ? 'Loading statistics' : 'Statistics API connected'}
          </Badge>

          <Badge tone="amber">
            Approval Management
          </Badge>
        </div>
      </section>
    </div>
  );
}
