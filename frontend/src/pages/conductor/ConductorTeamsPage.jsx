import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Shield, Trash2, Users, X } from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { TeamLogo } from '../../components/TeamLogo';
import { EmptyState } from '../../components/EmptyState';
import { Alert, Badge, Button, Card, Input, Spinner } from '../../components/ui';
import { createTeam, deleteTeam, fetchMyTeams } from '../../services/team.service';

const INITIAL_FORM = {
  name: '',
  shortName: '',
  city: '',
  homeVenue: '',
  description: '',
  accentColor: '#00E676',
};

export function ConductorTeamsPage() {
  const [teams, setTeams] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTeams = useCallback(async (q = search) => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchMyTeams({ search: q || undefined, limit: 50 });
      setTeams(payload.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadTeams('');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await createTeam(form);
      setForm(INITIAL_FORM);
      setShowModal(false);
      await loadTeams(search);
    } catch (err) {
      setFormError(err.message || 'Failed to create team.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(team) {
    if (!window.confirm(`Archive team "${team.name}"?`)) return;
    try {
      await deleteTeam(team.id);
      setTeams((prev) => prev.filter((t) => t.id !== team.id));
    } catch (err) {
      setError(err.message || 'Unable to delete team.');
    }
  }

  return (
    <ConductorLayout
      title="My Teams"
      subtitle="Create teams, upload logos, and manage player squads."
      actions={
        <Button size="sm" onClick={() => { setFormError(''); setShowModal(true); }}>
          <Plus className="h-4 w-4" />
          New Team
        </Button>
      }
    >
      <div className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadTeams(search);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your teams..."
              className="w-full rounded-lg border border-navy-600 bg-navy-800 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-accent-500 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">Search</Button>
        </form>

        {error && <Alert tone="error">{error}</Alert>}

        {loading ? (
          <div className="py-12 text-center">
            <Spinner label="Loading teams..." />
          </div>
        ) : teams.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <Card key={team.id} className="flex flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <TeamLogo team={team} size="lg" />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-white">{team.name}</h2>
                      <p className="text-xs font-medium text-accent-400">{team.shortName}</p>
                      {team.city && <p className="truncate text-xs text-slate-400">{team.city}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(team)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-live/15 hover:text-red-400 cursor-pointer"
                    aria-label={`Archive ${team.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-navy-700 pt-3">
                  <Badge tone="slate">
                    <Users className="h-3 w-3" />
                    {team.playerCount || 0} players
                  </Badge>
                  <Link to={`/conductor/teams/${team.id}`}>
                    <Button variant="secondary" size="sm">Manage Squad</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Shield}
            title="No teams created yet"
            description="Create your first team to start adding players, uploading logos, and scheduling matches."
            action={
              <Button size="sm" onClick={() => setShowModal(true)}>
                <Plus className="h-4 w-4" />
                Create First Team
              </Button>
            }
          />
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between border-b border-navy-700 pb-3">
              <h2 className="text-base font-bold text-white">Create New Team</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {formError && <Alert tone="error">{formError}</Alert>}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Team name"
                    placeholder="Mumbai Strikers"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <Input
                  label="Short name"
                  placeholder="MUM"
                  maxLength={6}
                  value={form.shortName}
                  onChange={(e) => setForm((p) => ({ ...p, shortName: e.target.value.toUpperCase() }))}
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="City"
                  placeholder="Mumbai"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                />
                <Input
                  label="Home venue"
                  placeholder="Wankhede Stadium"
                  value={form.homeVenue}
                  onChange={(e) => setForm((p) => ({ ...p, homeVenue: e.target.value }))}
                />
              </div>

              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Input
                    label="Description"
                    placeholder="Club or franchise tagline"
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="accentColor" className="block text-xs font-medium text-slate-300">
                    Color
                  </label>
                  <input
                    id="accentColor"
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-navy-600 bg-navy-900 p-1"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Team'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </ConductorLayout>
  );
}
