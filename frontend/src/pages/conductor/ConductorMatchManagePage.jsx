import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Coins,
  Pause,
  Play,
  Radio,
  Save,
  Users,
} from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { TeamLogo } from '../../components/TeamLogo';
import { Alert, Badge, Button, Card, Input, Spinner, StatusDot } from '../../components/ui';
import {
  cancelMatch,
  completeMatch,
  conductToss,
  fetchMyMatchById,
  pauseMatch,
  resumeMatch,
  savePlayingXI,
  startMatch,
} from '../../services/match.service';
import { formatMatchDate, MATCH_STATUS_META } from '../../utils/formatters';

export function ConductorMatchManagePage() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const [xiA, setXiA] = useState([]);
  const [xiB, setXiB] = useState([]);
  const [toss, setToss] = useState({ winnerTeamId: '', decision: 'bat' });
  const [resultForm, setResultForm] = useState({
    winnerTeamId: '',
    resultType: 'win_runs',
    summary: '',
  });

  const loadMatch = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchMyMatchById(id);
      const data = payload.data;
      setMatch(data);
      setXiA(data.playingXI?.teamA || []);
      setXiB(data.playingXI?.teamB || []);
      setToss({
        winnerTeamId: data.toss?.winnerTeamId || data.teamA?.id || '',
        decision: data.toss?.decision || 'bat',
      });
    } catch (err) {
      setError(err.message || 'Unable to load match.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  function togglePlayer(list, setList, playerId) {
    if (list.includes(playerId)) {
      setList(list.filter((pid) => pid !== playerId));
    } else if (list.length < 11) {
      setList([...list, playerId]);
    }
  }

  async function runAction(fn, successMessage) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ tone: 'success', text: successMessage });
      await loadMatch();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  const preStart = match && ['upcoming', 'toss_done'].includes(match.status);
  const statusMeta = MATCH_STATUS_META[match?.status] || MATCH_STATUS_META.upcoming;

  return (
    <ConductorLayout
      title={match ? match.title : 'Match Setup'}
      subtitle={match ? `${match.format} • ${match.oversPerInnings} overs • ${match.venue}` : 'Playing XI, toss & lifecycle'}
      actions={
        match && (
          <Link to={`/matches/${match.id}`}>
            <Button variant="secondary" size="sm">Public View</Button>
          </Link>
        )
      }
    >
      <div className="space-y-6">
        <Link
          to="/conductor/matches"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-accent-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Matches
        </Link>

        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading match details..." /></div>
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : match ? (
          <>
            {/* Match header card */}
            <Card className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-2">
                    <TeamLogo team={match.teamA} size="lg" />
                    <TeamLogo team={match.teamB} size="lg" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-white">
                        {match.teamA?.name} vs {match.teamB?.name}
                      </h2>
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
                    </div>
                    <p className="text-xs text-slate-400">
                      {match.seriesName} • {formatMatchDate(match.matchDate)} • {match.venue}
                    </p>
                  </div>
                </div>

                {match.status === 'live' && (
                  <Link to={`/conductor/matches/${match.id}/score`}>
                    <Button size="sm">
                      <Radio className="h-4 w-4" />
                      Open Live Scorer
                    </Button>
                  </Link>
                )}
              </div>
            </Card>

            {/* Step 1: Playing XI */}
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-accent-500" />
                  <h3 className="text-sm font-bold text-white">1. Playing XI</h3>
                </div>
                {preStart && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => savePlayingXI(match.id, { teamA: xiA, teamB: xiB }),
                        'Playing XI saved.'
                      )
                    }
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Playing XI
                  </Button>
                )}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {[
                  { team: match.teamA, squad: match.squads?.teamA || [], selected: xiA, setter: setXiA },
                  { team: match.teamB, squad: match.squads?.teamB || [], selected: xiB, setter: setXiB },
                ].map(({ team, squad, selected, setter }) => (
                  <div key={team?.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{team?.name}</span>
                      <Badge tone={selected.length >= 2 ? 'green' : 'amber'}>
                        {selected.length} / 11
                      </Badge>
                    </div>
                    {squad.length ? (
                      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                        {squad.map((p) => {
                          const checked = selected.includes(p.id);
                          return (
                            <label
                              key={p.id}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                                preStart ? 'cursor-pointer' : 'opacity-75'
                              } ${
                                checked
                                  ? 'border-accent-500/50 bg-accent-500/10 text-white'
                                  : 'border-navy-700 bg-navy-900 text-slate-300'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  disabled={!preStart}
                                  checked={checked}
                                  onChange={() => togglePlayer(selected, setter, p.id)}
                                  className="accent-accent-500"
                                />
                                <span className="font-medium">{p.name}</span>
                                {p.isCaptain && <Badge tone="green">C</Badge>}
                                {p.isWicketkeeper && <Badge tone="amber">WK</Badge>}
                              </span>
                              <span className="text-[11px] text-slate-400">{p.role}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-lg border border-dashed border-navy-600 p-3 text-xs text-slate-400">
                        No players in {team?.shortName}. Add players in{' '}
                        <Link to={`/conductor/teams/${team?.id}`} className="text-accent-400 underline">
                          Manage Squad
                        </Link>
                        .
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Step 2: Toss */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-navy-700 pb-3">
                <Coins className="h-4 w-4 text-accent-500" />
                <h3 className="text-sm font-bold text-white">2. Conduct Toss</h3>
              </div>

              {preStart ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Toss Winner</label>
                    <select
                      value={toss.winnerTeamId}
                      onChange={(e) => setToss((p) => ({ ...p, winnerTeamId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                    >
                      <option value={match.teamA?.id}>{match.teamA?.name}</option>
                      <option value={match.teamB?.id}>{match.teamB?.name}</option>
                    </select>
                  </div>
                  <div className="w-full space-y-1.5 sm:w-44">
                    <label className="block text-xs font-medium text-slate-300">Elected to</label>
                    <select
                      value={toss.decision}
                      onChange={(e) => setToss((p) => ({ ...p, decision: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                    >
                      <option value="bat">Bat first</option>
                      <option value="bowl">Bowl first</option>
                    </select>
                  </div>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      runAction(() => conductToss(match.id, toss), 'Toss recorded.')
                    }
                  >
                    Record Toss
                  </Button>
                </div>
              ) : match.toss ? (
                <p className="text-sm text-slate-300">
                  <strong>
                    {match.toss.winnerTeamId === match.teamA?.id
                      ? match.teamA?.name
                      : match.teamB?.name}
                  </strong>{' '}
                  won the toss and elected to <strong>{match.toss.decision}</strong> first.
                </p>
              ) : (
                <p className="text-xs text-slate-400">No toss recorded.</p>
              )}
            </Card>

            {/* Step 3: Lifecycle Controls */}
            <Card className="p-5 space-y-4">
              <h3 className="border-b border-navy-700 pb-3 text-sm font-bold text-white">
                3. Match Controls
              </h3>

              <div className="flex flex-wrap gap-2">
                {match.status === 'toss_done' && (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      runAction(() => startMatch(match.id, {}), 'Match is now live!')
                    }
                  >
                    <Play className="h-4 w-4" />
                    Start Match (Innings 1)
                  </Button>
                )}

                {match.status === 'live' && (
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => runAction(() => pauseMatch(match.id, {}), 'Match paused.')}
                  >
                    <Pause className="h-4 w-4" />
                    Pause Match
                  </Button>
                )}

                {match.status === 'paused' && (
                  <Button
                    disabled={busy}
                    onClick={() => runAction(() => resumeMatch(match.id), 'Match resumed.')}
                  >
                    <Play className="h-4 w-4" />
                    Resume Match
                  </Button>
                )}

                {!['completed', 'cancelled'].includes(match.status) && (
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm('Cancel this match? This cannot be undone.')) {
                        runAction(() => cancelMatch(match.id), 'Match cancelled.');
                      }
                    }}
                  >
                    <Ban className="h-4 w-4" />
                    Cancel Match
                  </Button>
                )}
              </div>

              {['live', 'paused'].includes(match.status) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(
                      () =>
                        completeMatch(match.id, {
                          ...resultForm,
                          winnerTeamId: resultForm.winnerTeamId || null,
                        }),
                      'Match completed and final result published.'
                    );
                  }}
                  className="space-y-3 border-t border-navy-700 pt-4"
                >
                  <p className="text-xs font-semibold text-slate-300">Complete Match &amp; Publish Result</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={resultForm.resultType}
                      onChange={(e) => setResultForm((p) => ({ ...p, resultType: e.target.value }))}
                      className="rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-white"
                    >
                      <option value="win_runs">Won by runs</option>
                      <option value="win_wickets">Won by wickets</option>
                      <option value="tie">Tie</option>
                      <option value="draw">Draw</option>
                      <option value="no_result">No result</option>
                    </select>
                    <select
                      value={resultForm.winnerTeamId}
                      onChange={(e) => setResultForm((p) => ({ ...p, winnerTeamId: e.target.value }))}
                      className="rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-white"
                    >
                      <option value="">No winner (Tie / Draw / NR)</option>
                      <option value={match.teamA?.id}>{match.teamA?.name}</option>
                      <option value={match.teamB?.id}>{match.teamB?.name}</option>
                    </select>
                  </div>
                  <Input
                    label="Result summary"
                    placeholder="e.g. Mumbai Strikers won by 24 runs"
                    value={resultForm.summary}
                    onChange={(e) => setResultForm((p) => ({ ...p, summary: e.target.value }))}
                    required
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    <CheckCircle2 className="h-4 w-4" />
                    Publish Final Result
                  </Button>
                </form>
              )}

              {match.result?.summary && (
                <Alert tone="success" title="Final Result">
                  {match.result.summary}
                </Alert>
              )}
            </Card>
          </>
        ) : null}
      </div>
    </ConductorLayout>
  );
}
