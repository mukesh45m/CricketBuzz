import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, ChevronRight, Plus, X } from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { TeamLogo } from '../../components/TeamLogo';
import { EmptyState } from '../../components/EmptyState';
import { Alert, Badge, Button, Card, Input, Spinner, StatusDot } from '../../components/ui';
import { createMatch, fetchMyMatches } from '../../services/match.service';
import { fetchMyTeams } from '../../services/team.service';
import { formatMatchDate, MATCH_STATUS_META } from '../../utils/formatters';

const DEFAULT_OVERS = { T10: 10, T20: 20, ODI: 50, Test: 90, Custom: 15 };
const FORMATS = ['T10', 'T20', 'ODI', 'Test', 'Custom'];
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'toss_done', label: 'Toss Done' },
  { value: 'active', label: 'Live' },
  { value: 'completed', label: 'Completed' },
];

export function ConductorMatchesPage() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    title: '',
    seriesName: '',
    teamAId: '',
    teamBId: '',
    format: 'T20',
    oversPerInnings: 20,
    matchDate: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
    venue: '',
    isFeatured: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [matchPayload, teamPayload] = await Promise.all([
        fetchMyMatches({ status: statusFilter, limit: 50 }),
        fetchMyTeams({ limit: 50 }),
      ]);
      setMatches(matchPayload.data || []);
      setTeams(teamPayload.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load matches.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await createMatch({
        ...form,
        seriesName: form.seriesName.trim() || 'Independent Fixture',
        oversPerInnings: Number(form.oversPerInnings),
        matchDate: new Date(form.matchDate).toISOString(),
      });
      setShowCreate(false);
      setForm((p) => ({ ...p, title: '', venue: '', teamAId: '', teamBId: '' }));
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Failed to create match.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConductorLayout
      title="Matches & Scoring"
      subtitle="Schedule matches, pick Playing XI, conduct toss, and launch live scoring."
      actions={
        <Button
          size="sm"
          onClick={() => {
            setFormError('');
            setShowCreate(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Match
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                statusFilter === f.value
                  ? 'bg-accent-500 text-navy-950'
                  : 'border border-navy-700 bg-navy-800 text-slate-300 hover:bg-navy-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading matches..." /></div>
        ) : matches.length ? (
          <div className="space-y-3">
            {matches.map((match) => {
              const meta = MATCH_STATUS_META[match.status] || MATCH_STATUS_META.upcoming;
              return (
                <Card
                  key={match.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex -space-x-2">
                      <TeamLogo team={match.teamA} size="md" />
                      <TeamLogo team={match.teamB} size="md" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-bold text-white">{match.title}</h2>
                        <Badge tone="slate">{match.format} {match.oversPerInnings}ov</Badge>
                      </div>
                      <p className="truncate text-xs text-slate-400">
                        {match.seriesName} • {match.venue} • {formatMatchDate(match.matchDate)}
                      </p>
                      {match.result?.summary && (
                        <p className="mt-0.5 text-xs font-semibold text-accent-400">
                          {match.result.summary}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={meta.tone}>
                      <StatusDot
                        color={
                          meta.tone === 'red'
                            ? 'red'
                            : meta.tone === 'amber'
                              ? 'amber'
                              : meta.tone === 'green'
                                ? 'green'
                                : 'slate'
                        }
                        pulse={meta.pulse}
                      />
                      {meta.label}
                    </Badge>
                    <Link to={`/conductor/matches/${match.id}`}>
                      <Button variant="secondary" size="sm">
                        Manage
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={CalendarPlus}
            title="No matches found"
            description={
              teams.length < 2
                ? 'Create at least two teams in My Teams before scheduling a match.'
                : 'Schedule your first fixture to configure Playing XI and toss.'
            }
            action={
              teams.length < 2 ? (
                <Link to="/conductor/teams">
                  <Button variant="secondary" size="sm">Go to My Teams</Button>
                </Link>
              ) : (
                <Button size="sm" onClick={() => setShowCreate(true)}>
                  <Plus className="h-4 w-4" />
                  Create Match
                </Button>
              )
            }
          />
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between border-b border-navy-700 pb-3">
              <h2 className="text-base font-bold text-white">Create New Match</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {teams.length < 2 ? (
              <Alert tone="warning" title="Two teams required">
                Please create at least two teams in <Link to="/conductor/teams" className="underline">My Teams</Link> before creating a match.
              </Alert>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                {formError && <Alert tone="error">{formError}</Alert>}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Team A</label>
                    <select
                      required
                      value={form.teamAId}
                      onChange={(e) => setForm((p) => ({ ...p, teamAId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                    >
                      <option value="">Select Team A</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Team B</label>
                    <select
                      required
                      value={form.teamBId}
                      onChange={(e) => setForm((p) => ({ ...p, teamBId: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                    >
                      <option value="">Select Team B</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Format</label>
                    <select
                      value={form.format}
                      onChange={(e) => {
                        const fmt = e.target.value;
                        setForm((p) => ({
                          ...p,
                          format: fmt,
                          oversPerInnings: DEFAULT_OVERS[fmt] ?? 20,
                        }));
                      }}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                    >
                      {FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>{fmt}</option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Overs per innings"
                    type="number"
                    min={1}
                    max={150}
                    value={form.oversPerInnings}
                    onChange={(e) => setForm((p) => ({ ...p, oversPerInnings: e.target.value }))}
                    required
                  />
                </div>

                <Input
                  label="Venue"
                  placeholder="Wankhede Stadium, Mumbai"
                  value={form.venue}
                  onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                  required
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Match Date & Time"
                    type="datetime-local"
                    value={form.matchDate}
                    onChange={(e) => setForm((p) => ({ ...p, matchDate: e.target.value }))}
                    required
                  />
                  <Input
                    label="Series / Tournament"
                    placeholder="Summer Cup 2026"
                    value={form.seriesName}
                    onChange={(e) => setForm((p) => ({ ...p, seriesName: e.target.value }))}
                  />
                </div>

                <Input
                  label="Match Title (optional)"
                  placeholder="Auto-generated if left blank"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                />

                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                    className="accent-accent-500"
                  />
                  Feature on homepage when live
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Creating...' : 'Create Match'}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}
    </ConductorLayout>
  );
}
