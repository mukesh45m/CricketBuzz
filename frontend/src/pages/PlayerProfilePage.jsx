import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, User } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { TeamLogo } from '../components/TeamLogo';
import { Alert, Badge, Card, Spinner } from '../components/ui';
import { fetchPlayerById } from '../services/public.service';

function StatBox({ label, value }) {
  return (
    <div className="rounded-lg border border-navy-700 bg-navy-900 p-3 text-center">
      <p className="tabular-nums-score text-lg font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}

export function PlayerProfilePage() {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchPlayerById(id)
      .then((payload) => setPlayer(payload.data))
      .catch((err) => setError(err.message || 'Unable to load player profile.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Link
          to="/teams"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-accent-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Teams
        </Link>

        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading player profile..." /></div>
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : player ? (
          <>
            <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-navy-600 bg-navy-700 text-accent-500">
                <User className="h-9 w-9" />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-white">{player.name}</h1>
                  <Badge tone="blue">{player.role}</Badge>
                  {player.jerseyNumber !== null && (
                    <Badge tone="slate">#{player.jerseyNumber}</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {[player.battingStyle, player.bowlingStyle, player.nationality]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
                {player.bio && <p className="text-sm text-slate-300">{player.bio}</p>}
              </div>
            </Card>

            {player.teams?.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">Teams</h2>
                <div className="flex flex-wrap gap-3">
                  {player.teams.map((t) => (
                    <Link key={t.id} to={`/teams/${t.id}`}>
                      <Card className="flex items-center gap-2.5 px-4 py-2.5 hover:border-accent-500/50">
                        <TeamLogo team={t} size="sm" />
                        <span className="text-sm font-semibold text-white">{t.name}</span>
                        {t.isCaptain && <Badge tone="green">C</Badge>}
                        {t.isWicketkeeper && <Badge tone="amber">WK</Badge>}
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5 space-y-4">
                <h2 className="text-base font-bold text-white">Batting Career</h2>
                <div className="grid grid-cols-3 gap-2.5">
                  <StatBox label="Matches" value={player.careerStats.matches} />
                  <StatBox label="Innings" value={player.careerStats.batting.innings} />
                  <StatBox label="Runs" value={player.careerStats.batting.runs} />
                  <StatBox label="Highest" value={player.careerStats.batting.highest} />
                  <StatBox label="Average" value={player.careerStats.batting.average} />
                  <StatBox label="Strike Rate" value={player.careerStats.batting.strikeRate} />
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <h2 className="text-base font-bold text-white">Bowling Career</h2>
                <div className="grid grid-cols-3 gap-2.5">
                  <StatBox label="Matches" value={player.careerStats.matches} />
                  <StatBox label="Innings" value={player.careerStats.bowling.innings} />
                  <StatBox label="Overs" value={player.careerStats.bowling.overs} />
                  <StatBox label="Wickets" value={player.careerStats.bowling.wickets} />
                  <StatBox label="Maidens" value={player.careerStats.bowling.maidens} />
                  <StatBox label="Economy" value={player.careerStats.bowling.economy} />
                </div>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
