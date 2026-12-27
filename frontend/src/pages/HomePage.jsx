import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  Newspaper,
  Radio,
  RefreshCw,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { MatchCard } from '../components/MatchCard';
import { MatchCardSkeleton } from '../components/MatchCardSkeleton';
import { EmptyState } from '../components/EmptyState';
import { TeamLogo } from '../components/TeamLogo';
import { Alert, Badge, Button, Card, StatusDot } from '../components/ui';
import { fetchHomeOverview } from '../services/public.service';

function SectionHeader({ icon: Icon, title, subtitle, to, linkLabel = 'View all', live = false }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
            live
              ? 'border-live/30 bg-live/10 text-red-400'
              : 'border-navy-700 bg-navy-800 text-accent-500'
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white">{title}</h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>

      {to && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-400 hover:text-accent-300"
        >
          {linkLabel}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchHomeOverview();
      setData(payload.data);
    } catch (err) {
      setError(err.message || 'Failed to load matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const counts = data?.counts || { live: 0, upcoming: 0, completed: 0 };

  return (
    <PublicLayout>
      {/* Top scoreboard summary band */}
      <section className="border-b border-navy-700 bg-navy-950/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <Badge tone="green">
                <StatusDot color="green" pulse />
                Live Match Center
              </Badge>
              <span className="text-xs text-slate-400">Real-time scores &amp; commentary</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Follow every ball across live &amp; upcoming fixtures.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/live"
              className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-4 py-2.5 transition-colors hover:border-live/40"
            >
              <StatusDot color="red" pulse={counts.live > 0} />
              <div>
                <p className="tabular-nums-score text-base font-bold leading-none text-white">
                  {counts.live}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">Live</p>
              </div>
            </Link>
            <Link
              to="/upcoming"
              className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-4 py-2.5 transition-colors hover:border-info/40"
            >
              <div>
                <p className="tabular-nums-score text-base font-bold leading-none text-white">
                  {counts.upcoming}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">Upcoming</p>
              </div>
            </Link>
            <Link
              to="/results"
              className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-4 py-2.5 transition-colors hover:border-accent-500/40"
            >
              <div>
                <p className="tabular-nums-score text-base font-bold leading-none text-white">
                  {counts.completed}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">Results</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {error && (
          <Alert tone="error" title="Could not load homepage data">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={loadHome}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {/* 1. Featured Live Matches */}
        <section>
          <SectionHeader
            icon={Radio}
            title="Featured Live Matches"
            subtitle="Top ongoing fixtures updating in real time"
            to="/live"
            live
          />
          {loading ? (
            <MatchCardSkeleton count={3} />
          ) : data?.featuredLive?.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.featuredLive.map((match) => (
                <MatchCard key={match.id} match={match} featured />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Radio}
              title="No live matches right now"
              description="Once an approved Match Conductor starts a match, it will appear here automatically."
              action={
                <Link to="/upcoming">
                  <Button variant="secondary" size="sm">Browse Upcoming Matches</Button>
                </Link>
              }
            />
          )}
        </section>

        {/* 2. All Live Matches (only rendered separately when more than featured) */}
        {!loading && data?.liveMatches?.length > 3 && (
          <section>
            <SectionHeader
              icon={Radio}
              title="All Live Matches"
              subtitle="Every active fixture across tournaments"
              to="/live"
              live
            />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.liveMatches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          </section>
        )}

        {/* 3. Upcoming Matches */}
        <section>
          <SectionHeader
            icon={CalendarClock}
            title="Upcoming Matches"
            subtitle="Scheduled fixtures and completed tosses"
            to="/upcoming"
          />
          {loading ? (
            <MatchCardSkeleton count={3} />
          ) : data?.upcomingMatches?.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.upcomingMatches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarClock}
              title="No upcoming fixtures scheduled"
              description="New fixtures created by match conductors will appear here with dates, venues, and toss status."
            />
          )}
        </section>

        {/* 4. Recent Results */}
        <section>
          <SectionHeader
            icon={Trophy}
            title="Recent Results"
            subtitle="Completed matches and final outcomes"
            to="/results"
          />
          {loading ? (
            <MatchCardSkeleton count={3} />
          ) : data?.recentResults?.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.recentResults.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Trophy}
              title="No completed results yet"
              description="Finished matches and published scorecards will appear in this section."
            />
          )}
        </section>

        {/* 5. Popular Teams */}
        <section>
          <SectionHeader
            icon={Users}
            title="Popular Teams"
            subtitle="Registered squads competing on CricketBuzz"
            to="/teams"
            linkLabel="Browse directory"
          />
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl border border-navy-700 bg-navy-800" />
              ))}
            </div>
          ) : data?.popularTeams?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {data.popularTeams.map((team) => (
                <Link key={team.id} to={`/teams?search=${encodeURIComponent(team.shortName)}`}>
                  <Card className="flex items-center gap-3 p-4 transition-colors hover:border-accent-500/50">
                    <TeamLogo team={team} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{team.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {team.shortName}
                        {team.city ? ` • ${team.city}` : ''}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Shield}
              title="No teams registered yet"
              description="Match conductors can create teams, upload logos, and build squads from their dashboard."
            />
          )}
        </section>

        {/* 6. Cricket News (Future module placeholder) */}
        <section>
          <SectionHeader
            icon={Newspaper}
            title="Cricket News &amp; Editorial"
            subtitle="Match previews, post-match wraps, and tournament highlights"
          />
          <Card className="flex flex-col items-start justify-between gap-4 border-navy-700 bg-navy-800/70 p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <Badge tone="slate">Future Module</Badge>
              <h3 className="pt-1 text-base font-semibold text-white">
                Editorial feed coming soon
              </h3>
              <p className="max-w-xl text-xs text-slate-400">
                Match reports, series roundups, and player interviews will live here once enabled in a future release.
              </p>
            </div>
            <Link to="/register">
              <Button variant="secondary" size="sm">Register as Conductor</Button>
            </Link>
          </Card>
        </section>
      </div>
    </PublicLayout>
  );
}
