import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Database, RefreshCw, Server, ShieldCheck, Zap } from 'lucide-react';
import { Badge, Button, Card, StatusDot } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { fetchHealth } from '../services/api';

function DependencyRow({ icon: Icon, label, statusText, tone }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-850 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-700 text-slate-200">
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-sm font-medium text-slate-200">{label}</span>
      </div>
      <Badge tone={tone}>
        <StatusDot
          color={tone === 'green' ? 'green' : tone === 'amber' ? 'amber' : tone === 'red' ? 'red' : 'slate'}
          pulse={tone === 'green'}
        />
        {statusText}
      </Badge>
    </div>
  );
}

export function SetupStatusPage() {
  const { user, isAuthenticated } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchHealth();
      setHealth(payload.data);
    } catch (err) {
      setHealth(null);
      setError(err.message || 'Unable to reach CricketBuzz API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const mongoStatus = health?.dependencies?.mongodb?.status;
  const redisInfo = health?.dependencies?.redis;

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <header className="border-b border-navy-700 bg-navy-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500 text-navy-950 font-extrabold">
              <Zap className="h-5 w-5" />
            </span>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">
                Cricket<span className="text-accent-500">Buzz</span>
              </span>
              <p className="text-[11px] font-medium text-slate-400 leading-none">
                Live Score &amp; Match Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Link to="/profile">
                <Button variant="secondary" size="sm">
                  {user?.name?.split(' ')[0] || 'Profile'}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-500">
              System Diagnostics
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              Platform Infrastructure Status
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Live connectivity check against the CricketBuzz Express API, MongoDB replica set, and Redis cache layer.
            </p>
          </div>

          <Button variant="secondary" size="md" onClick={loadHealth} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
        </div>

        <Card className="p-6">
          <div className="mb-5 flex items-center justify-between border-b border-navy-700 pb-4">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-accent-500" />
              <h2 className="text-base font-semibold text-white">Runtime Dependencies</h2>
            </div>
            {health && (
              <span className="tabular-nums-score text-xs text-slate-400">
                Uptime: {health.uptimeSeconds}s
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3" aria-busy="true">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-14 animate-pulse rounded-lg border border-navy-700 bg-navy-850"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-live/30 bg-live/10 p-4">
              <p className="text-sm font-semibold text-red-300">API unreachable or degraded</p>
              <p className="mt-1 text-xs text-red-200/80">{error}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <DependencyRow
                icon={Server}
                label={`Express API (${health.environment})`}
                statusText="Online"
                tone="green"
              />
              <DependencyRow
                icon={Database}
                label={`MongoDB (${health.dependencies.mongodb.name || 'cricketbuzz'})`}
                statusText={mongoStatus || 'unknown'}
                tone={mongoStatus === 'connected' ? 'green' : 'red'}
              />
              <DependencyRow
                icon={ShieldCheck}
                label="Redis Cache Layer"
                statusText={
                  !redisInfo?.enabled
                    ? 'disabled'
                    : redisInfo?.status || 'disconnected'
                }
                tone={
                  !redisInfo?.enabled
                    ? 'slate'
                    : redisInfo?.status === 'ready'
                      ? 'green'
                      : 'amber'
                }
              />
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
