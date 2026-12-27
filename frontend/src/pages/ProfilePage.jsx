import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save, User, Zap } from 'lucide-react';
import { Alert, Badge, Button, Card, Input, StatusDot } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { changePassword, updateProfile } from '../services/auth.service';

const STATUS_BADGE = {
  approved: { tone: 'green', label: 'Approved' },
  pending: { tone: 'amber', label: 'Pending Approval' },
  rejected: { tone: 'red', label: 'Rejected' },
  suspended: { tone: 'red', label: 'Suspended' },
};

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    organization: user?.organization || '',
    bio: user?.bio || '',
  });
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const badge = STATUS_BADGE[user?.approvalStatus] || STATUS_BADGE.approved;

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const payload = await updateProfile(profile);
      setUser(payload.data.user);
      setProfileMsg({ tone: 'success', text: payload.message });
    } catch (err) {
      setProfileMsg({ tone: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordMsg(null);
    setSavingPassword(true);
    try {
      const payload = await changePassword(passwords);
      setUser(payload.data.user);
      setPasswords({ currentPassword: '', newPassword: '' });
      setPasswordMsg({ tone: 'success', text: payload.message });
    } catch (err) {
      setPasswordMsg({ tone: 'error', text: err.message });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <header className="border-b border-navy-700 bg-navy-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500 text-navy-950">
              <Zap className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Cricket<span className="text-accent-500">Buzz</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/">
              <Button variant="ghost" size="sm">System Status</Button>
            </Link>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-navy-600 bg-navy-700 text-xl font-bold text-accent-500">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            <div>
              <h1 className="text-xl font-bold text-white">{user?.name}</h1>
              <p className="text-sm text-slate-400">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{user?.role?.replace('_', ' ').toUpperCase()}</Badge>
            <Badge tone={badge.tone}>
              <StatusDot
                color={badge.tone === 'green' ? 'green' : badge.tone === 'amber' ? 'amber' : 'red'}
              />
              {badge.label}
            </Badge>
          </div>
        </Card>

        {user?.role === 'conductor' && user?.approvalStatus === 'pending' && (
          <Alert tone="warning" title="Conductor Approval Pending">
            Your account is awaiting Super Admin verification. You can update your profile now, and match/team management unlocks once approved.
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-navy-700 pb-3">
              <User className="h-4 w-4 text-accent-500" />
              <h2 className="text-base font-semibold text-white">Profile Details</h2>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {profileMsg && <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>}

              <Input
                label="Full name"
                name="name"
                value={profile.name}
                onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
              <Input
                label="Phone"
                name="phone"
                value={profile.phone}
                onChange={(e) => setProfile((prev) => ({ ...prev, phone: e.target.value }))}
              />
              <Input
                label="Club / Organization"
                name="organization"
                value={profile.organization}
                onChange={(e) => setProfile((prev) => ({ ...prev, organization: e.target.value }))}
              />
              <div className="space-y-1.5">
                <label htmlFor="bio" className="block text-xs font-medium text-slate-300">
                  Bio
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  maxLength={300}
                  value={profile.bio}
                  onChange={(e) => setProfile((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  placeholder="Short bio or tournament role..."
                />
              </div>
              <Button type="submit" disabled={savingProfile}>
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-navy-700 pb-3">
              <KeyRound className="h-4 w-4 text-accent-500" />
              <h2 className="text-base font-semibold text-white">Change Password</h2>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {passwordMsg && <Alert tone={passwordMsg.tone}>{passwordMsg.text}</Alert>}

              <Input
                label="Current password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }))
                }
                required
              />
              <Input
                label="New password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                hint="Min 8 characters with uppercase, lowercase, and a number."
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords((prev) => ({ ...prev, newPassword: e.target.value }))
                }
                required
              />
              <Button type="submit" variant="secondary" disabled={savingPassword}>
                <KeyRound className="h-4 w-4" />
                {savingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
}
