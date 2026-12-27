import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquarePlus,
  PlayCircle,
  RefreshCw,
  Undo2,
  UserCheck,
} from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { Alert, Badge, Button, Card, Input, Spinner, StatusDot } from '../../components/ui';
import {
  fetchScoringState,
  postManualCommentary,
  recordDelivery,
  startSecondInnings,
  undoLastDelivery,
  updateActivePlayers,
} from '../../services/scoring.service';

const DISMISSALS = [
  { value: 'bowled', label: 'Bowled' },
  { value: 'caught', label: 'Caught' },
  { value: 'lbw', label: 'LBW' },
  { value: 'run_out', label: 'Run Out' },
  { value: 'stumped', label: 'Stumped' },
  { value: 'hit_wicket', label: 'Hit Wicket' },
  { value: 'retired_out', label: 'Retired Out' },
  { value: 'obstructing_field', label: 'Obstructing Field' },
];

const EXTRA_OPTIONS = [
  { value: 'none', label: 'Normal' },
  { value: 'wide', label: 'Wide' },
  { value: 'no_ball', label: 'No Ball' },
  { value: 'bye', label: 'Bye' },
  { value: 'leg_bye', label: 'Leg Bye' },
  { value: 'penalty', label: 'Penalty' },
];

function BallPill({ label }) {
  const isWicket = label.includes('W');
  const isBoundary = label === '4' || label === '6' || label.includes('4nb') || label.includes('6nb');
  const cls = isWicket
    ? 'bg-live text-white'
    : isBoundary
      ? 'bg-accent-500 text-navy-950 font-bold'
      : 'bg-navy-700 text-slate-200';
  return (
    <span className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums-score ${cls}`}>
      {label}
    </span>
  );
}

export function ConductorScoringPage() {
  const { id } = useParams();
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [players, setPlayers] = useState({ strikerId: '', nonStrikerId: '', bowlerId: '' });
  const [extraType, setExtraType] = useState('none');
  const [extraRuns, setExtraRuns] = useState(0);
  const [showWicket, setShowWicket] = useState(false);
  const [wicket, setWicket] = useState({
    dismissalType: 'caught',
    dismissedPlayerId: '',
    fielderId: '',
    crossedOnDismissal: false,
  });
  const [commentaryText, setCommentaryText] = useState('');
  const [manualNote, setManualNote] = useState('');

  const syncState = useCallback((data) => {
    setState(data);
    if (data?.activeInnings) {
      setPlayers({
        strikerId: data.activeInnings.strikerId || '',
        nonStrikerId: data.activeInnings.nonStrikerId || '',
        bowlerId: data.activeInnings.currentBowlerId || '',
      });
    }
  }, []);

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchScoringState(id);
      syncState(payload.data);
    } catch (err) {
      setError(err.message || 'Unable to load scoring console.');
    } finally {
      setLoading(false);
    }
  }, [id, syncState]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  async function handleSavePlayers(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const body = {};
      if (players.strikerId) body.strikerId = players.strikerId;
      if (players.nonStrikerId) body.nonStrikerId = players.nonStrikerId;
      if (players.bowlerId) body.bowlerId = players.bowlerId;
      const payload = await updateActivePlayers(id, body);
      syncState(payload.data);
      setNotice({ tone: 'success', text: 'Crease players updated.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleBall(runsOffBat) {
    setBusy(true);
    setNotice(null);
    try {
      const body = {
        strikerId: players.strikerId || undefined,
        nonStrikerId: players.nonStrikerId || undefined,
        bowlerId: players.bowlerId || undefined,
        runsOffBat: ['wide', 'bye', 'leg_bye', 'penalty'].includes(extraType) ? 0 : runsOffBat,
        extraType,
        extraRuns: extraType === 'none' ? 0 : Number(extraRuns || (['bye', 'leg_bye'].includes(extraType) ? Math.max(1, runsOffBat) : 0)),
        penaltyRuns: extraType === 'penalty' ? Number(extraRuns || 5) : 0,
        wicket: showWicket
          ? {
              isWicket: true,
              dismissalType: wicket.dismissalType,
              dismissedPlayerId: wicket.dismissedPlayerId || players.strikerId || undefined,
              fielderId: wicket.fielderId || null,
              crossedOnDismissal: Boolean(wicket.crossedOnDismissal),
            }
          : { isWicket: false },
        commentaryText,
      };
      const payload = await recordDelivery(id, body);
      syncState(payload.data);
      setExtraType('none');
      setExtraRuns(0);
      setShowWicket(false);
      setCommentaryText('');
      setWicket((w) => ({ ...w, dismissedPlayerId: '', fielderId: '', crossedOnDismissal: false }));
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    setBusy(true);
    setNotice(null);
    try {
      const payload = await undoLastDelivery(id);
      syncState(payload.data);
      setNotice({ tone: 'info', text: payload.message });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleStartSecondInnings() {
    setBusy(true);
    setNotice(null);
    try {
      const payload = await startSecondInnings(id, {});
      syncState(payload.data);
      setNotice({ tone: 'success', text: 'Second innings started! Select openers and bowler.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleManualCommentary(e) {
    e.preventDefault();
    if (!manualNote.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      await postManualCommentary(id, { text: manualNote.trim(), type: 'manual' });
      setManualNote('');
      await loadState();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  const inn = state?.activeInnings;
  const match = state?.match;
  const outSet = new Set(state?.outPlayerIds || []);
  const availableBatters = (state?.battingPlayers || []).filter((p) => !outSet.has(p.id));

  const battingTeam =
    inn && match
      ? inn.battingTeamId === match.teamA.id
        ? match.teamA
        : match.teamB
      : null;

  return (
    <ConductorLayout
      title={match ? `Live Scorer — ${match.title}` : 'Live Scoring Console'}
      subtitle={match ? `${match.format} • ${match.venue}` : 'Ball-by-ball console'}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadState} disabled={busy || loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleUndo}
            disabled={busy || !inn?.canUndo}
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo Ball
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={`/conductor/matches/${id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-accent-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Match Setup
          </Link>
          <Link to={`/matches/${id}`} className="text-xs font-semibold text-accent-400 hover:underline">
            View Public Scorecard
          </Link>
        </div>

        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading scoring console..." /></div>
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : !inn ? (
          <Alert tone="warning" title="Match not started">
            Conduct the toss and start the match before using the live scorer.
          </Alert>
        ) : (
          <>
            {/* Scoreboard banner */}
            <Card className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={match.status === 'live' ? 'red' : 'green'}>
                      <StatusDot color={match.status === 'live' ? 'red' : 'green'} pulse={match.status === 'live'} />
                      {match.status.toUpperCase()}
                    </Badge>
                    <Badge tone="slate">Innings {inn.inningsNumber}</Badge>
                    <span className="text-xs text-slate-400">{battingTeam?.name} batting</span>
                  </div>
                  <div className="flex items-baseline gap-3 tabular-nums-score">
                    <span className="text-4xl font-extrabold text-white">
                      {inn.totalRuns}/{inn.wickets}
                    </span>
                    <span className="text-lg font-semibold text-slate-400">
                      ({inn.overs} / {inn.maxOvers} ov)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                    <span>CRR: <strong className="text-white">{inn.runRate}</strong></span>
                    {inn.target && (
                      <span>Target: <strong className="text-accent-400">{inn.target}</strong></span>
                    )}
                    {inn.requiredRunRate !== null && (
                      <span>RRR: <strong className="text-amber-300">{inn.requiredRunRate}</strong></span>
                    )}
                    <span>Extras: <strong className="text-white">{inn.extras?.total || 0}</strong></span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(inn.recentBalls || []).slice(-10).map((b, i) => (
                    <BallPill key={`${i}-${b}`} label={b} />
                  ))}
                </div>
              </div>

              {match.result?.summary && (
                <Alert tone="success" title="Match Complete" className="mt-4">
                  {match.result.summary}
                </Alert>
              )}

              {inn.status === 'completed' && inn.inningsNumber === 1 && match.status === 'live' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent-500/30 bg-accent-500/10 p-4">
                  <p className="text-sm font-semibold text-white">
                    Innings 1 complete! Target set: <strong>{inn.totalRuns + 1}</strong>
                  </p>
                  <Button size="sm" onClick={handleStartSecondInnings} disabled={busy}>
                    <PlayCircle className="h-4 w-4" />
                    Start 2nd Innings
                  </Button>
                </div>
              )}
            </Card>

            {/* Active Players Bar */}
            {inn.status === 'in_progress' && (
              <Card className="p-5">
                <form onSubmit={handleSavePlayers} className="grid gap-3 md:grid-cols-4 md:items-end">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-accent-400">Striker *</label>
                    <select
                      value={players.strikerId}
                      onChange={(e) => setPlayers((p) => ({ ...p, strikerId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Select striker</option>
                      {availableBatters.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Non-Striker *</label>
                    <select
                      value={players.nonStrikerId}
                      onChange={(e) => setPlayers((p) => ({ ...p, nonStrikerId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Select non-striker</option>
                      {availableBatters.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-amber-300">Bowler *</label>
                    <select
                      value={players.bowlerId}
                      onChange={(e) => setPlayers((p) => ({ ...p, bowlerId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Select bowler</option>
                      {(state?.bowlingPlayers || []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {inn.previousBowlerId === p.id ? ' (prev over)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" variant="secondary" disabled={busy}>
                    <UserCheck className="h-4 w-4" />
                    Set Crease
                  </Button>
                </form>
              </Card>
            )}

            {/* Ball Entry Console */}
            {inn.status === 'in_progress' && match.status === 'live' && (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {EXTRA_OPTIONS.map((ex) => (
                      <button
                        key={ex.value}
                        type="button"
                        onClick={() => {
                          setExtraType(ex.value);
                          if (ex.value === 'penalty') setExtraRuns(5);
                          else if (['bye', 'leg_bye'].includes(ex.value)) setExtraRuns(1);
                          else setExtraRuns(0);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          extraType === ex.value
                            ? 'bg-amber-400 text-navy-950'
                            : 'border border-navy-600 bg-navy-900 text-slate-300 hover:bg-navy-700'
                        }`}
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowWicket((v) => !v)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      showWicket
                        ? 'border-live bg-live text-white'
                        : 'border-live/40 bg-live/10 text-red-300 hover:bg-live/20'
                    }`}
                  >
                    {showWicket ? 'Wicket: ON' : '+ Wicket'}
                  </button>
                </div>

                {extraType !== 'none' && (
                  <div className="max-w-xs">
                    <Input
                      label={
                        extraType === 'penalty'
                          ? 'Penalty runs'
                          : extraType === 'wide'
                            ? 'Additional runs off wide (on top of +1)'
                            : extraType === 'no_ball'
                              ? 'Bye runs off no-ball'
                              : `${extraType.replace('_', ' ')} runs`
                      }
                      type="number"
                      min={0}
                      max={10}
                      value={extraRuns}
                      onChange={(e) => setExtraRuns(e.target.value)}
                    />
                  </div>
                )}

                {showWicket && (
                  <div className="grid gap-3 rounded-lg border border-live/30 bg-live/10 p-4 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-red-200">Dismissal Type</label>
                      <select
                        value={wicket.dismissalType}
                        onChange={(e) => setWicket((w) => ({ ...w, dismissalType: e.target.value }))}
                        className="w-full rounded-lg border border-live/40 bg-navy-900 px-3 py-2 text-sm text-white"
                      >
                        {DISMISSALS.map((d) => (
                          <option key={d.value} value={d.value}>{d.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-red-200">Dismissed Batter</label>
                      <select
                        value={wicket.dismissedPlayerId || players.strikerId}
                        onChange={(e) => setWicket((w) => ({ ...w, dismissedPlayerId: e.target.value }))}
                        className="w-full rounded-lg border border-live/40 bg-navy-900 px-3 py-2 text-sm text-white"
                      >
                        {[players.strikerId, players.nonStrikerId]
                          .filter(Boolean)
                          .map((pid) => {
                            const found = state.battingPlayers.find((p) => p.id === pid);
                            return (
                              <option key={pid} value={pid}>
                                {found?.name || 'Batter'}
                              </option>
                            );
                          })}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-red-200">Fielder (optional)</label>
                      <select
                        value={wicket.fielderId}
                        onChange={(e) => setWicket((w) => ({ ...w, fielderId: e.target.value }))}
                        className="w-full rounded-lg border border-live/40 bg-navy-900 px-3 py-2 text-sm text-white"
                      >
                        <option value="">None</option>
                        {(state?.bowlingPlayers || []).map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <Input
                  placeholder="Optional ball commentary (auto-generated if left blank)..."
                  value={commentaryText}
                  onChange={(e) => setCommentaryText(e.target.value)}
                />

                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
                  {[0, 1, 2, 3, 4, 5, 6].map((runs) => (
                    <button
                      key={runs}
                      type="button"
                      disabled={busy}
                      onClick={() => handleBall(runs)}
                      className={`h-14 rounded-xl text-xl font-extrabold tabular-nums-score transition-transform active:scale-95 disabled:opacity-50 cursor-pointer ${
                        runs === 4 || runs === 6
                          ? 'bg-accent-500 text-navy-950 hover:bg-accent-400'
                          : 'border border-navy-600 bg-navy-700 text-white hover:bg-navy-600'
                      }`}
                    >
                      {runs}
                    </button>
                  ))}
                </div>
              </Card>
            )}

            {/* Mini Scorecard + Commentary */}
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <Card className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-navy-700 bg-navy-850 uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Batter</th>
                        <th className="px-3 py-2.5 text-right">R</th>
                        <th className="px-3 py-2.5 text-right">B</th>
                        <th className="px-3 py-2.5 text-right">4s</th>
                        <th className="px-3 py-2.5 text-right">6s</th>
                        <th className="px-3 py-2.5 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-700/80 tabular-nums-score">
                      {(inn.battingStats || []).map((b) => (
                        <tr key={b.playerId}>
                          <td className="px-4 py-2.5">
                            <span className="font-semibold text-white">
                              {b.name}
                              {inn.strikerId === b.playerId ? ' *' : ''}
                            </span>
                            <span className="block text-[11px] font-sans text-slate-400">
                              {b.dismissalText}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-white">{b.runs}</td>
                          <td className="px-3 py-2.5 text-right text-slate-300">{b.balls}</td>
                          <td className="px-3 py-2.5 text-right text-slate-400">{b.fours}</td>
                          <td className="px-3 py-2.5 text-right text-slate-400">{b.sixes}</td>
                          <td className="px-3 py-2.5 text-right text-slate-300">{b.strikeRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>

                <Card className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-navy-700 bg-navy-850 uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Bowler</th>
                        <th className="px-3 py-2.5 text-right">O</th>
                        <th className="px-3 py-2.5 text-right">M</th>
                        <th className="px-3 py-2.5 text-right">R</th>
                        <th className="px-3 py-2.5 text-right">W</th>
                        <th className="px-3 py-2.5 text-right">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-700/80 tabular-nums-score">
                      {(inn.bowlingStats || []).map((bw) => (
                        <tr key={bw.playerId}>
                          <td className="px-4 py-2.5 font-semibold text-white">
                            {bw.name}
                            {inn.currentBowlerId === bw.playerId ? ' *' : ''}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-300">{bw.overs}</td>
                          <td className="px-3 py-2.5 text-right text-slate-400">{bw.maidens}</td>
                          <td className="px-3 py-2.5 text-right text-slate-300">{bw.runs}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-accent-400">{bw.wickets}</td>
                          <td className="px-3 py-2.5 text-right text-slate-300">{bw.economy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </div>

              <Card className="flex flex-col p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">Live Commentary</h3>
                <form onSubmit={handleManualCommentary} className="flex gap-2">
                  <input
                    type="text"
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    placeholder="Add note..."
                    className="flex-1 rounded-lg border border-navy-600 bg-navy-900 px-3 py-1.5 text-xs text-white placeholder-slate-500"
                  />
                  <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                  </Button>
                </form>
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {(state?.commentary || []).map((c) => (
                    <div key={c.id} className="rounded-lg border border-navy-700 bg-navy-900 p-2.5 text-xs">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="tabular-nums-score font-bold text-accent-400">{c.overLabel}</span>
                        {c.badgeLabel && <Badge tone={c.type === 'wicket' ? 'red' : 'slate'}>{c.badgeLabel}</Badge>}
                      </div>
                      <p className="text-slate-300">{c.text}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </ConductorLayout>
  );
}
