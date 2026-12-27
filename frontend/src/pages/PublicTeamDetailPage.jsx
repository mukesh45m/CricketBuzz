import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, MapPin, Shield, Users } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { TeamLogo } from '../components/TeamLogo';
import { EmptyState } from '../components/EmptyState';
import { Alert, Badge, Card, Spinner } from '../components/ui';
import { fetchTeamById } from '../services/public.service';

export function PublicTeamDetailPage() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchTeamById(id)
      .then((payload) => setTeam(payload.data))
      .catch((err) => setError(err.message || 'Unable to load team.'))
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
          <div className="py-12 text-center"><Spinner label="Loading team..." /></div>
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : team ? (
          <>
            <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
              <TeamLogo team={team} size="lg" className="h-20 w-20 text-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-white">{team.name}</h1>
                  <Badge tone="green">{team.shortName}</Badge>
                </div>
                {(team.city || team.homeVenue) && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5" />
                    {[team.homeVenue, team.city].filter(Boolean).join(', ')}
                  </p>
                )}
                {team.description && <p className="text-sm text-slate-300">{team.description}</p>}
              </div>
            </Card>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Users className="h-4 w-4 text-accent-500" />
                Squad ({team.players?.length || 0})
              </h2>

              {team.players?.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {team.players.map((player) => (
                    <Link key={player.id} to={`/players/${player.id}`}>
                      <Card className="flex h-full flex-col justify-between p-4 transition-colors hover:border-accent-500/50">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-white">{player.name}</p>
                            <p className="text-xs text-slate-400">{player.role}</p>
                          </div>
                          {player.jerseyNumber !== null && (
                            <span className="tabular-nums-score rounded bg-navy-700 px-2 py-0.5 text-xs font-semibold text-slate-300">
                              #{player.jerseyNumber}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {player.isCaptain && (
                            <Badge tone="green"><Crown className="h-3 w-3" />Captain</Badge>
                          )}
                          {player.isWicketkeeper && (
                            <Badge tone="amber"><Shield className="h-3 w-3" />WK</Badge>
                          )}
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No squad members listed"
                  description="The match conductor hasn't added players to this team yet."
                />
              )}
            </section>
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
