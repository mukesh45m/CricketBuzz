import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MapPin, Search, Shield } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { TeamLogo } from '../components/TeamLogo';
import { EmptyState } from '../components/EmptyState';
import { Alert, Badge, Button, Card } from '../components/ui';
import { fetchTeams } from '../services/public.service';

export function TeamsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);

  const [teams, setTeams] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTeams = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchTeams({ search: search || undefined, page, limit: 12 });
      setTeams(payload.data || []);
      setMeta(payload.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setSearch(trimmed);
    setPage(1);
    setSearchParams(trimmed ? { search: trimmed } : {});
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Teams Directory</h1>
            <p className="mt-1 text-sm text-slate-400">
              Explore registered cricket teams across CricketBuzz ({meta.total} total).
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search team name or city..."
                className="w-full rounded-lg border border-navy-600 bg-navy-800 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-accent-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">Search</Button>
          </form>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl border border-navy-700 bg-navy-800" />
            ))}
          </div>
        ) : teams.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Link key={team.id} to={`/teams/${team.id}`}>
                  <Card className="flex h-full flex-col justify-between p-5 transition-colors hover:border-accent-500/50">
                    <div className="flex items-center gap-3.5">
                      <TeamLogo team={team} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-base font-bold text-white">{team.name}</h2>
                          {team.isPopular && <Badge tone="green">Popular</Badge>}
                        </div>
                        <p className="text-xs font-medium text-accent-400">{team.shortName}</p>
                      </div>
                    </div>

                    {(team.city || team.homeVenue || team.description) && (
                      <div className="mt-4 space-y-1.5 border-t border-navy-700 pt-3 text-xs text-slate-400">
                        {(team.city || team.homeVenue) && (
                          <p className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            {[team.homeVenue, team.city].filter(Boolean).join(', ')}
                          </p>
                        )}
                        {team.description && (
                          <p className="line-clamp-2 text-slate-400">{team.description}</p>
                        )}
                      </div>
                    )}
                  </Card>
                </Link>
              ))}
            </div>

            {meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-navy-700 pt-4">
                <span className="text-xs text-slate-400">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon={Shield}
            title="No teams found"
            description="No registered teams match your search criteria."
          />
        )}
      </div>
    </PublicLayout>
  );
}
