import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { TeamLogo } from '../components/TeamLogo';
import { Alert, Badge, Card, Spinner, StatusDot } from '../components/ui';
import { fetchMatchById } from '../services/public.service';
import { formatMatchDate, getTeamScoreDisplay, MATCH_STATUS_META } from '../utils/formatters';

export function MatchDetailStubPage() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchMatchById(id)
      .then((payload) => setMatch(payload.data))
      .catch((err) => setError(err.message || 'Unable to load match.'))
      .finally(() => setLoading(false));
  }, [id]);

  const statusMeta = MATCH_STATUS_META[match?.status] || MATCH_STATUS_META.upcoming;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-accent-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        {loading ? (
          <div className="py-12 text-center">
            <Spinner label="Loading match center..." />
          </div>
        ) : error ? (
          <Alert tone="error" title="Match unavailable">{error}</Alert>
        ) : match ? (
          <>
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700 pb-4">
                <div className="flex items-center gap-2">
                  <Badge tone={statusMeta.tone}>
                    <StatusDot
                      color={
                        statusMeta.tone === 'red'
                          ? 'red'
                          : statusMeta.tone === 'amber'
                            ? 'amber'
                            : statusMeta.tone === 'green'
                              ? 'green'
                              : 'slate'
                      }
                      pulse={statusMeta.pulse}
                    />
                    {statusMeta.label}
                  </Badge>
                  <Badge tone="slate">{match.format}</Badge>
                </div>
                <span className="text-xs font-medium text-slate-400">{match.seriesName}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[match.teamA, match.teamB].map((team) => {
                  const score = getTeamScoreDisplay(match, team?.id);
                  return (
                    <div
                      key={team?.id || Math.random()}
                      className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-900 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <TeamLogo team={team} size="lg" />
                        <div>
                          <p className="text-base font-bold text-white">{team?.name || 'TBA'}</p>
                          <p className="text-xs text-slate-400">{team?.shortName}</p>
                        </div>
                      </div>
                      <div className="text-right tabular-nums-score">
                        <p className="text-xl font-bold text-white">{score?.allScores || '—'}</p>
                        {score && <p className="text-xs text-slate-400">{score.overs}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-navy-700 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {match.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatMatchDate(match.matchDate)}
                </span>
                {match.result?.summary && (
                  <span className="font-semibold text-accent-400">{match.result.summary}</span>
                )}
              </div>
            </Card>

            <Alert tone="info" title="Full Match Center Coming in Phases 8–9">
              Detailed innings scorecards, fall of wickets, partnerships, teams Playing XI, and live Socket.IO ball-by-ball commentary will expand this page after the live scoring engine is built.
            </Alert>
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
