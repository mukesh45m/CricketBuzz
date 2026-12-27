import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw, Search, Trophy } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { MatchCard } from '../components/MatchCard';
import { MatchCardSkeleton } from '../components/MatchCardSkeleton';
import { EmptyState } from '../components/EmptyState';
import { Alert, Button } from '../components/ui';
import { fetchMatches } from '../services/public.service';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Results' },
];

const FORMATS = ['all', 'T10', 'T20', 'ODI', 'Test', 'Custom'];

export function MatchesPage({ defaultStatus = 'all', title = 'Matches', subtitle = 'Browse and filter matches across every format.' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || defaultStatus;
  const initialFormat = searchParams.get('format') || 'all';
  const initialSeries = searchParams.get('series') || '';
  const initialSearch = searchParams.get('search') || '';
  const initialPage = Number(searchParams.get('page')) || 1;

  const [status, setStatus] = useState(initialStatus);
  const [format, setFormat] = useState(initialFormat);
  const [series, setSeries] = useState(initialSeries);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(initialPage);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setStatus(searchParams.get('status') || defaultStatus);
    setSeries(searchParams.get('series') || '');
    const urlSearch = searchParams.get('search') || '';
    setSearchInput(urlSearch);
    setSearch(urlSearch);
    setPage(Number(searchParams.get('page')) || 1);
  }, [defaultStatus, searchParams]);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchMatches({
        status,
        format,
        series: series || undefined,
        search: search || undefined,
        page,
        limit: 12,
      });
      setItems(payload.data || []);
      setMeta(payload.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load matches.');
    } finally {
      setLoading(false);
    }
  }, [status, format, series, search, page]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  function applyQuery(next) {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([k, v]) => {
      if (!v || v === 'all' || (k === 'page' && Number(v) === 1)) {
        params.delete(k);
      } else {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
    applyQuery({ search: searchInput.trim(), page: 1 });
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <p className="mt-1 text-sm text-slate-400">
              {series ? `Series: ${series}` : subtitle}
            </p>
          </div>
          <span className="text-xs font-medium text-slate-400">
            {meta.total} {meta.total === 1 ? 'match' : 'matches'} found
          </span>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-navy-700 bg-navy-800 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                  applyQuery({ status: tab.value, page: 1 });
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  status === tab.value
                    ? 'bg-accent-500 text-navy-950'
                    : 'bg-navy-900 text-slate-300 hover:bg-navy-700'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <span className="mx-1 hidden h-5 w-px bg-navy-600 sm:inline-block" />

            <select
              value={format}
              onChange={(e) => {
                setFormat(e.target.value);
                setPage(1);
                applyQuery({ format: e.target.value, page: 1 });
              }}
              aria-label="Filter by format"
              className="rounded-lg border border-navy-600 bg-navy-900 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-accent-500 focus:outline-none"
            >
              {FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt === 'all' ? 'All Formats' : fmt}
                </option>
              ))}
            </select>

            {series && (
              <button
                type="button"
                onClick={() => {
                  setSeries('');
                  applyQuery({ series: '', page: 1 });
                }}
                className="rounded-lg border border-accent-500/40 bg-accent-500/10 px-2.5 py-1 text-xs font-medium text-accent-400 cursor-pointer"
              >
                {series} ×
              </button>
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search team, venue, series..."
                className="w-full rounded-lg border border-navy-600 bg-navy-900 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-accent-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>
        </div>

        {error && (
          <Alert tone="error" title="Error loading matches">
            <div className="flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={loadMatches}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {loading ? (
          <MatchCardSkeleton count={6} />
        ) : items.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((match) => (
                <MatchCard key={match.id} match={match} />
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
                    onClick={() => {
                      const next = Math.max(1, page - 1);
                      setPage(next);
                      applyQuery({ page: next });
                    }}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => {
                      const next = page + 1;
                      setPage(next);
                      applyQuery({ page: next });
                    }}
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
            icon={Trophy}
            title="No matches found"
            description="Try adjusting your status, format, or search query."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatus('all');
                  setFormat('all');
                  setSeries('');
                  setSearch('');
                  setSearchInput('');
                  setPage(1);
                  setSearchParams({});
                }}
              >
                Clear Filters
              </Button>
            }
          />
        )}
      </div>
    </PublicLayout>
  );
}
