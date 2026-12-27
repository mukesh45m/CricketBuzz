import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  UserCog,
  X,
  Zap,
} from 'lucide-react';
import { Badge, Button, StatusDot } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/conductor', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/conductor/teams', label: 'My Teams', icon: Shield },
  { to: '/conductor/matches', label: 'Matches & Scoring', icon: CalendarPlus },
  { to: '/conductor/profile', label: 'Profile & Security', icon: UserCog },
];

const APPROVAL_META = {
  approved: { tone: 'green', label: 'Approved', dot: 'green' },
  pending: { tone: 'amber', label: 'Pending Approval', dot: 'amber' },
  rejected: { tone: 'red', label: 'Rejected', dot: 'red' },
  suspended: { tone: 'red', label: 'Suspended', dot: 'red' },
};

export function ConductorLayout({ title, subtitle, actions = null, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const approval = APPROVAL_META[user?.approvalStatus] || APPROVAL_META.approved;

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500 text-navy-950">
              <Zap className="h-4.5 w-4.5" />
            </span>
            <div>
              <span className="block text-base font-extrabold leading-none text-white">
                Cricket<span className="text-accent-500">Buzz</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Conductor
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-navy-800 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Conductor Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-500/15 text-accent-400 border border-accent-500/25'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-navy-700 pt-4">
        <div className="rounded-lg border border-navy-700 bg-navy-850 p-3 space-y-1.5">
          <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          <Badge tone={approval.tone} className="mt-1">
            <StatusDot color={approval.dot} />
            {approval.label}
          </Badge>
        </div>

        <div className="flex gap-2">
          <Link to="/" className="flex-1">
            <Button variant="secondary" size="sm" className="w-full">
              <Globe className="h-3.5 w-3.5" />
              Public
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleLogout} title="Logout">
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-navy-700 bg-navy-950 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 border-r border-navy-700 bg-navy-950">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-navy-700 bg-navy-950/90 backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-navy-700 bg-navy-800 text-slate-200 lg:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-white">{title}</h1>
                {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
