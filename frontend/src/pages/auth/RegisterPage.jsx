import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, UserCheck, UserPlus } from 'lucide-react';
import { Alert, Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../features/auth/AuthLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'conductor',
    phone: '',
    organization: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      await register(form);
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
      if (Array.isArray(err.details)) {
        const mapped = {};
        for (const item of err.details) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register as a Match Conductor to run matches or as a Public Viewer."
    >
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">Account type</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  value: 'conductor',
                  label: 'Match Conductor',
                  desc: 'Create teams & score',
                  icon: UserCheck,
                },
                {
                  value: 'viewer',
                  label: 'Viewer',
                  desc: 'Follow live scores',
                  icon: Eye,
                },
              ].map((option) => {
                const Icon = option.icon;
                const active = form.role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, role: option.value }))}
                    className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-accent-500 bg-accent-500/10 text-white'
                        : 'border-navy-600 bg-navy-900 text-slate-300 hover:border-navy-500'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-accent-500' : 'text-slate-400'}`} />
                    <span className="text-xs font-semibold">{option.label}</span>
                    <span className="text-[11px] text-slate-400">{option.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {form.role === 'conductor' && (
            <Alert tone="info">
              Conductor accounts start as <strong>Pending</strong> until approved by a Super Admin.
            </Alert>
          )}

          <Input
            label="Full name"
            name="name"
            placeholder="Rahul Sharma"
            value={form.name}
            error={fieldErrors.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />

          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            error={fieldErrors.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Min 8 chars, upper, lower & number"
            hint="Use at least 8 characters with uppercase, lowercase, and a number."
            value={form.password}
            error={fieldErrors.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            required
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Phone (optional)"
              name="phone"
              placeholder="+91 9876543210"
              value={form.phone}
              error={fieldErrors.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            />
            <Input
              label="Club / Org (optional)"
              name="organization"
              placeholder="City Cricket Club"
              value={form.organization}
              error={fieldErrors.organization}
              onChange={(e) => setForm((prev) => ({ ...prev, organization: e.target.value }))}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>
      </Card>

      <p className="mt-5 text-center text-sm text-slate-400">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-accent-500 hover:text-accent-400">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
