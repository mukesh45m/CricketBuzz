import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Crown,
  Edit3,
  Plus,
  Save,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { ConductorLayout } from '../../layouts/ConductorLayout';
import { TeamLogo } from '../../components/TeamLogo';
import { EmptyState } from '../../components/EmptyState';
import { Alert, Badge, Button, Card, Input, Spinner } from '../../components/ui';
import {
  addPlayerToTeam,
  fetchMyTeamById,
  removePlayerFromTeam,
  updateTeam,
  updateTeamPlayer,
  uploadTeamLogo,
} from '../../services/team.service';

const ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'];

const INITIAL_PLAYER = {
  name: '',
  role: 'Batsman',
  battingStyle: 'Right-hand bat',
  bowlingStyle: '',
  nationality: '',
  jerseyNumber: '',
  isCaptain: false,
  isWicketkeeper: false,
};

export function ConductorTeamDetailPage() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [teamForm, setTeamForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [savingTeam, setSavingTeam] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [playerForm, setPlayerForm] = useState(INITIAL_PLAYER);
  const [addingPlayer, setAddingPlayer] = useState(false);

  const [editingPlayer, setEditingPlayer] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchMyTeamById(id);
      setTeam(payload.data);
      setTeamForm({
        name: payload.data.name,
        shortName: payload.data.shortName,
        city: payload.data.city || '',
        homeVenue: payload.data.homeVenue || '',
        description: payload.data.description || '',
        accentColor: payload.data.accentColor || '#00E676',
      });
    } catch (err) {
      setError(err.message || 'Unable to load team.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  async function handleSaveTeam(e) {
    e.preventDefault();
    setSavingTeam(true);
    setNotice(null);
    try {
      const payload = await updateTeam(id, teamForm);
      setTeam((prev) => ({ ...prev, ...payload.data }));
      setNotice({ tone: 'success', text: 'Team information updated.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setSavingTeam(false);
    }
  }

  async function handleLogoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setNotice(null);
    try {
      const payload = await uploadTeamLogo(id, file);
      setTeam((prev) => ({ ...prev, logoUrl: payload.data.logoUrl }));
      setNotice({ tone: 'success', text: 'Team logo updated.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleAddPlayer(e) {
    e.preventDefault();
    setAddingPlayer(true);
    setNotice(null);
    try {
      await addPlayerToTeam(id, {
        ...playerForm,
        jerseyNumber: playerForm.jerseyNumber === '' ? null : Number(playerForm.jerseyNumber),
      });
      setPlayerForm(INITIAL_PLAYER);
      await loadTeam();
      setNotice({ tone: 'success', text: 'Player added to squad.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setAddingPlayer(false);
    }
  }

  async function handleQuickFlag(player, flag) {
    setNotice(null);
    try {
      await updateTeamPlayer(id, player.id, { [flag]: !player[flag] });
      await loadTeam();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  }

  async function handleRemovePlayer(player) {
    if (!window.confirm(`Remove ${player.name} from ${team.name}?`)) return;
    try {
      await removePlayerFromTeam(id, player.id);
      setTeam((prev) => ({
        ...prev,
        players: prev.players.filter((p) => p.id !== player.id),
      }));
      setNotice({ tone: 'success', text: `${player.name} removed from squad.` });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  }

  async function handleSavePlayerEdit(e) {
    e.preventDefault();
    if (!editingPlayer) return;
    setSavingEdit(true);
    setNotice(null);
    try {
      await updateTeamPlayer(id, editingPlayer.id, {
        name: editingPlayer.name,
        role: editingPlayer.role,
        battingStyle: editingPlayer.battingStyle,
        bowlingStyle: editingPlayer.bowlingStyle,
        nationality: editingPlayer.nationality,
        jerseyNumber:
          editingPlayer.jerseyNumber === '' || editingPlayer.jerseyNumber === null
            ? null
            : Number(editingPlayer.jerseyNumber),
        isCaptain: Boolean(editingPlayer.isCaptain),
        isWicketkeeper: Boolean(editingPlayer.isWicketkeeper),
      });
      setEditingPlayer(null);
      await loadTeam();
      setNotice({ tone: 'success', text: 'Player details updated.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <ConductorLayout
      title={team ? team.name : 'Manage Team'}
      subtitle={team ? `${team.shortName} • ${team.players?.length || 0} players` : 'Team & squad management'}
    >
      <div className="space-y-6">
        <Link
          to="/conductor/teams"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-accent-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Teams
        </Link>

        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading squad..." /></div>
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : team && teamForm ? (
          <>
            {/* Team info & Logo */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="flex flex-col items-center justify-center gap-4 p-6 text-center">
                <TeamLogo team={team} size="lg" className="h-20 w-20 text-lg" />
                <div>
                  <p className="text-sm font-bold text-white">{team.name}</p>
                  <p className="text-xs text-slate-400">PNG, JPEG, or WebP (max 2MB)</p>
                </div>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                    disabled={uploadingLogo}
                  />
                  <span className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-600">
                    <Upload className="h-3.5 w-3.5 text-accent-500" />
                    {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  </span>
                </label>
              </Card>

              <Card className="p-6 lg:col-span-2">
                <h2 className="mb-4 text-sm font-bold text-white">Team Details</h2>
                <form onSubmit={handleSaveTeam} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <Input
                        label="Team name"
                        value={teamForm.name}
                        onChange={(e) => setTeamForm((p) => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <Input
                      label="Short name"
                      maxLength={6}
                      value={teamForm.shortName}
                      onChange={(e) =>
                        setTeamForm((p) => ({ ...p, shortName: e.target.value.toUpperCase() }))
                      }
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="City"
                      value={teamForm.city}
                      onChange={(e) => setTeamForm((p) => ({ ...p, city: e.target.value }))}
                    />
                    <Input
                      label="Home venue"
                      value={teamForm.homeVenue}
                      onChange={(e) => setTeamForm((p) => ({ ...p, homeVenue: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <Input
                        label="Description"
                        value={teamForm.description}
                        onChange={(e) => setTeamForm((p) => ({ ...p, description: e.target.value }))}
                      />
                    </div>
                    <input
                      type="color"
                      aria-label="Team accent color"
                      value={teamForm.accentColor}
                      onChange={(e) => setTeamForm((p) => ({ ...p, accentColor: e.target.value }))}
                      className="h-10 w-12 cursor-pointer rounded-lg border border-navy-600 bg-navy-900 p-1"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={savingTeam}>
                    <Save className="h-3.5 w-3.5" />
                    {savingTeam ? 'Saving...' : 'Save Team'}
                  </Button>
                </form>
              </Card>
            </div>

            {/* Add player */}
            <Card className="p-6">
              <div className="mb-4 flex items-center gap-2 border-b border-navy-700 pb-3">
                <UserPlus className="h-4 w-4 text-accent-500" />
                <h2 className="text-sm font-bold text-white">Add Player to Squad</h2>
              </div>

              <form onSubmit={handleAddPlayer} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    label="Player name"
                    placeholder="Rohit Verma"
                    value={playerForm.name}
                    onChange={(e) => setPlayerForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                  <div className="space-y-1.5">
                    <label htmlFor="playerRole" className="block text-xs font-medium text-slate-300">
                      Role
                    </label>
                    <select
                      id="playerRole"
                      value={playerForm.role}
                      onChange={(e) => setPlayerForm((p) => ({ ...p, role: e.target.value }))}
                      className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white focus:border-accent-500 focus:outline-none"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Batting style"
                    placeholder="Right-hand bat"
                    value={playerForm.battingStyle}
                    onChange={(e) => setPlayerForm((p) => ({ ...p, battingStyle: e.target.value }))}
                  />
                  <Input
                    label="Bowling style"
                    placeholder="Right-arm fast"
                    value={playerForm.bowlingStyle}
                    onChange={(e) => setPlayerForm((p) => ({ ...p, bowlingStyle: e.target.value }))}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="w-28">
                      <Input
                        label="Jersey #"
                        type="number"
                        min={0}
                        max={999}
                        placeholder="18"
                        value={playerForm.jerseyNumber}
                        onChange={(e) => setPlayerForm((p) => ({ ...p, jerseyNumber: e.target.value }))}
                      />
                    </div>
                    <label className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={playerForm.isCaptain}
                        onChange={(e) => setPlayerForm((p) => ({ ...p, isCaptain: e.target.checked }))}
                        className="rounded border-navy-600 accent-accent-500"
                      />
                      Captain (C)
                    </label>
                    <label className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={playerForm.isWicketkeeper}
                        onChange={(e) =>
                          setPlayerForm((p) => ({ ...p, isWicketkeeper: e.target.checked }))
                        }
                        className="rounded border-navy-600 accent-accent-500"
                      />
                      Wicketkeeper (WK)
                    </label>
                  </div>

                  <Button type="submit" size="sm" disabled={addingPlayer}>
                    <Plus className="h-4 w-4" />
                    {addingPlayer ? 'Adding...' : 'Add Player'}
                  </Button>
                </div>
              </form>
            </Card>

            {/* Roster table */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white">
                Squad Roster ({team.players?.length || 0})
              </h2>

              {team.players?.length ? (
                <Card className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-navy-700 bg-navy-850 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Player</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Style</th>
                        <th className="px-4 py-3">Tags</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-700/80">
                      {team.players.map((player) => (
                        <tr key={player.id} className="hover:bg-navy-850/60">
                          <td className="px-4 py-3 tabular-nums-score text-xs text-slate-400">
                            {player.jerseyNumber ?? '—'}
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              to={`/players/${player.id}`}
                              className="font-semibold text-white hover:text-accent-400"
                            >
                              {player.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="blue">{player.role}</Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {[player.battingStyle, player.bowlingStyle].filter(Boolean).join(' • ') || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickFlag(player, 'isCaptain')}
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                  player.isCaptain
                                    ? 'border-accent-500/40 bg-accent-500/15 text-accent-400'
                                    : 'border-navy-600 bg-navy-900 text-slate-400 hover:text-white'
                                }`}
                              >
                                <Crown className="h-3 w-3" />C
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickFlag(player, 'isWicketkeeper')}
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                  player.isWicketkeeper
                                    ? 'border-warn/40 bg-warn/15 text-amber-300'
                                    : 'border-navy-600 bg-navy-900 text-slate-400 hover:text-white'
                                }`}
                              >
                                <Shield className="h-3 w-3" />WK
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingPlayer({
                                    ...player,
                                    jerseyNumber: player.jerseyNumber ?? '',
                                  })
                                }
                                className="rounded p-1.5 text-slate-400 hover:bg-navy-700 hover:text-white cursor-pointer"
                                aria-label={`Edit ${player.name}`}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePlayer(player)}
                                className="rounded p-1.5 text-slate-400 hover:bg-live/15 hover:text-red-400 cursor-pointer"
                                aria-label={`Remove ${player.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              ) : (
                <EmptyState
                  icon={UserPlus}
                  title="No players in this squad yet"
                  description="Use the form above to add at least 11 players before starting a match."
                />
              )}
            </div>
          </>
        ) : null}
      </div>

      {editingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between border-b border-navy-700 pb-3">
              <h2 className="text-base font-bold text-white">Edit Player</h2>
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSavePlayerEdit} className="space-y-3">
              <Input
                label="Player name"
                value={editingPlayer.name}
                onChange={(e) => setEditingPlayer((p) => ({ ...p, name: e.target.value }))}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Role</label>
                  <select
                    value={editingPlayer.role}
                    onChange={(e) => setEditingPlayer((p) => ({ ...p, role: e.target.value }))}
                    className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2.5 text-sm text-white"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Jersey #"
                  type="number"
                  min={0}
                  max={999}
                  value={editingPlayer.jerseyNumber}
                  onChange={(e) =>
                    setEditingPlayer((p) => ({ ...p, jerseyNumber: e.target.value }))
                  }
                />
              </div>
              <Input
                label="Batting style"
                value={editingPlayer.battingStyle}
                onChange={(e) => setEditingPlayer((p) => ({ ...p, battingStyle: e.target.value }))}
              />
              <Input
                label="Bowling style"
                value={editingPlayer.bowlingStyle}
                onChange={(e) => setEditingPlayer((p) => ({ ...p, bowlingStyle: e.target.value }))}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setEditingPlayer(null)}>Cancel</Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Player'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </ConductorLayout>
  );
}
