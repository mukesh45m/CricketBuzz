import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Trophy,
  Flag,
  ChartNoAxesCombined,
  ScrollText,
  Menu,
  X,
  LogOut,
  Activity,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
const NAV_ITEMS = [
  {
    label: 'Overview',
    path: '/admin',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Conductors',
    path: '/admin/conductors',
    icon: ShieldCheck,
  },
  {
    label: 'Users',
    path: '/admin/users',
    icon: Users,
  },
  {
    label: 'Matches',
    path: '/admin/matches',
    icon: Trophy,
  },
  {
    label: 'Teams',
    path: '/admin/teams',
    icon: Flag,
  },
  {
    label: 'Analytics',
    path: '/admin/analytics',
    icon: ChartNoAxesCombined,
  },
  {
    label: 'Audit Logs',
    path: '/admin/audit-logs',
    icon: ScrollText,
  },
];
function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    }
  };
  return (
    <div className="flex h-full flex-col bg-[#0B100D]">
      <div className="flex h-20 items-center gap-3 border-b border-[#1E2B23] px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00E676]/10">
          <Activity className="h-6 w-6 text-[#00E676]" />
        </div>
        <div>
          <h1 className="text-lg font-black tracking-tight text-white">
            CRICKET<span className="text-[#00E676]">BUZZ</span>
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Super Admin
          </p>
        </div>
      </div>
      <div className="px-4 pb-2 pt-7">
        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">
          Management
        </p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? 'border border-[#00E676]/20 bg-[#00E676]/10 text-[#00E676]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
              <ChevronRight className="ml-auto h-4 w-4 opacity-0 transition group-hover:opacity-60" />
            </NavLink>
          );
        })}
      </nav>
      <div className="border-t border-[#1E2B23] p-4">
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#121A17] p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00E676]/10 font-bold text-[#00E676]">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-xs text-slate-500">Super Admin</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Logout
        </button>
      </div>
    </div>
  );
}
export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#080B0B] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[#1E2B23] lg:block">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/70"
          />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-[#1E2B23] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-5 z-10 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#1E2B23] bg-[#080B0B]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-bold text-white">
                Administration
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your CricketBuzz platform
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#1E2B23] bg-[#121A17] px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-[#00E676]" />
            <span className="text-xs font-semibold text-slate-300">
              Admin Access
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
