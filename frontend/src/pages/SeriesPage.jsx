import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Layers } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { EmptyState } from '../components/EmptyState';
import { Alert, Badge, Card } from '../components/ui';
import { fetchSeries } from '../services/public.service';
import { formatShortDate } from '../utils/formatters';

export function SeriesPage() {
  const [seriesList, setSeriesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSeries()
      .then((payload) => setSeriesList(payload.data || []))
      .catch((err) => setError(err.message || 'Unable to load series.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Series &amp; Tournaments</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse fixtures grouped by series and tournament name.
          </p>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl border border-navy-700 bg-navy-800" />
            ))}
          </div>
        ) : seriesList.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {seriesList.map((series) => (
              <Link
                key={series.name}
                to={`/matches?series=${encodeURIComponent(series.name)}`}
              >
                <Card className="group flex h-full flex-col justify-between p-5 transition-colors hover:border-accent-500/50">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-bold text-white group-hover:text-accent-400">
                        {series.name}
                      </h2>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-accent-400" />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {series.formats?.map((fmt) => (
                        <Badge key={fmt} tone="slate">{fmt}</Badge>
                      ))}
                      {series.liveMatches > 0 && (
                        <Badge tone="red">{series.liveMatches} Live</Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-navy-700 pt-3 text-xs text-slate-400">
                    <span>{series.totalMatches} matches</span>
                    <span>Latest: {formatShortDate(series.latestDate)}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Layers}
            title="No series yet"
            description="Series automatically appear here once conductors schedule matches."
          />
        )}
      </div>
    </PublicLayout>
  );
}
