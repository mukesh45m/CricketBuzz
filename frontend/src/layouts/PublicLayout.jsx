
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  User,
  X,
  Zap,
  LayoutDashboard,
  ChevronRight,
} from 'lucide-react';

import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/live', label: 'Live Scores' },
  { to: '/upcoming', label: 'Upcoming' },
  { to: '/results', label: 'Results' },
  { to: '/series', label: 'Series' },
  { to: '/teams', label: 'Teams' },
];

export function PublicLayout({ children }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isConductor = user?.role === 'conductor';
  const isAdmin = user?.role === 'super_admin';

  const dashboardPath = isAdmin ? '/admin' : '/conductor';

  function handleSearch(e) {
    e.preventDefault();

    const trimmed = searchQuery.trim();

    if (!trimmed) {
      navigate('/matches');
    } else {
      navigate(`/matches?search=${encodeURIComponent(trimmed)}`);
    }

    setMobileOpen(false);
  }

  function closeMobileMenu() {
    setMobileOpen(false);
  }

  const navClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-[#00E676]/10 text-[#00E676]'
        : 'text-gray-400 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#080B0B] text-gray-100">

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#080B0B]/95 backdrop-blur-xl">

        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">

          {/* LOGO + DESKTOP NAVIGATION */}
          <div className="flex min-w-0 items-center gap-7">

            <Link
              to="/"
              className="group flex shrink-0 items-center gap-2.5"
              onClick={closeMobileMenu}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00E676] text-[#080B0B] shadow-[0_0_18px_rgba(0,230,118,0.12)] transition-transform duration-200 group-hover:scale-105">
                <Zap className="h-5 w-5 fill-current" />
              </span>

              <span className="text-lg font-extrabold tracking-tight text-white">
                Cricket<span className="text-[#00E676]">Buzz</span>
              </span>
            </Link>

            <nav
              className="hidden items-center gap-1 lg:flex"
              aria-label="Main Navigation"
            >
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={navClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* DESKTOP ACTIONS */}
          <div className="hidden shrink-0 items-center gap-3 md:flex">

            <form onSubmit={handleSearch} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search matches, teams..."
                aria-label="Search matches and teams"
                className="w-48 rounded-xl border border-white/10 bg-[#121A17] py-2 pl-9 pr-3 text-xs text-white outline-none transition-all placeholder:text-gray-600 focus:w-60 focus:border-[#00E676]/50 focus:ring-2 focus:ring-[#00E676]/10"
              />
            </form>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">

                {(isConductor || isAdmin) && (
                  <Link to={dashboardPath}>
                    <Button size="sm">
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                )}

                <Link to="/profile">
                  <Button variant="secondary" size="sm">
                    <User className="h-4 w-4 text-[#00E676]" />
                    <span className="max-w-24 truncate">
                      {user?.name?.split(' ')[0] || 'Profile'}
                    </span>
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>

                <Link to="/register">
                  <Button size="sm">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#121A17] text-gray-300 transition-colors hover:border-[#00E676]/40 hover:text-[#00E676] md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* MOBILE NAVIGATION */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#0B100D] px-4 py-5 md:hidden">

            {/* MOBILE SEARCH */}
            <form onSubmit={handleSearch} className="relative mb-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search matches or teams..."
                aria-label="Search matches and teams"
                className="w-full rounded-xl border border-white/10 bg-[#121A17] py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#00E676]/50"
              />
            </form>

            {/* MOBILE LINKS */}
            <nav
              className="grid grid-cols-2 gap-2"
              aria-label="Mobile Navigation"
            >
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={closeMobileMenu}
                  className={navClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* MOBILE ACCOUNT */}
            <div className="mt-5 border-t border-white/10 pt-4">

              {isAuthenticated ? (
                <div className="flex flex-col gap-2">

                  {(isConductor || isAdmin) && (
                    <Link to={dashboardPath} onClick={closeMobileMenu}>
                      <Button size="sm" className="w-full">
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Button>
                    </Link>
                  )}

                  <Link to="/profile" onClick={closeMobileMenu}>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <User className="h-4 w-4" />
                      My Profile ({user?.name?.split(' ')[0] || 'User'})
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    className="flex-1"
                    onClick={closeMobileMenu}
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      Login
                    </Button>
                  </Link>

                  <Link
                    to="/register"
                    className="flex-1"
                    onClick={closeMobileMenu}
                  >
                    <Button size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* PAGE CONTENT */}
      <main className="min-h-[60vh] flex-1">
        {children}
      </main>

      {/* FOOTER */}
      <footer className="mt-16 border-t border-white/[0.08] bg-[#080B0B]">

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">

          <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-4">

            {/* BRAND */}
            <div className="space-y-4">

              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00E676] text-[#080B0B]">
                  <Zap className="h-4 w-4 fill-current" />
                </span>

                <span className="text-base font-extrabold text-white">
                  Cricket<span className="text-[#00E676]">Buzz</span>
                </span>
              </Link>

              <p className="max-w-xs text-sm leading-6 text-gray-500">
                Your cricket match center for live scores, ball-by-ball
                commentary, detailed scorecards and match updates.
              </p>

              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="h-2 w-2 rounded-full bg-[#00E676]" />
                Cricket, updated ball by ball.
              </div>
            </div>

            {/* MATCHES */}
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-300">
                Matches
              </h3>

              <ul className="space-y-3 text-sm text-gray-500">
                <li>
                  <Link to="/live" className="transition-colors hover:text-[#00E676]">
                    Live Scores
                  </Link>
                </li>
                <li>
                  <Link to="/upcoming" className="transition-colors hover:text-[#00E676]">
                    Upcoming Fixtures
                  </Link>
                </li>
                <li>
                  <Link to="/results" className="transition-colors hover:text-[#00E676]">
                    Recent Results
                  </Link>
                </li>
                <li>
                  <Link to="/series" className="transition-colors hover:text-[#00E676]">
                    Series Hub
                  </Link>
                </li>
              </ul>
            </div>

            {/* DIRECTORY */}
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-300">
                Directory
              </h3>

              <ul className="space-y-3 text-sm text-gray-500">
                <li>
                  <Link to="/teams" className="transition-colors hover:text-[#00E676]">
                    All Teams
                  </Link>
                </li>
                <li>
                  <Link to="/matches" className="transition-colors hover:text-[#00E676]">
                    Search Matches
                  </Link>
                </li>
                <li>
                  <Link to="/status" className="transition-colors hover:text-[#00E676]">
                    System Status
                  </Link>
                </li>
              </ul>
            </div>

            {/* ACCOUNT */}
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-300">
                Account
              </h3>

              <ul className="space-y-3 text-sm text-gray-500">
                <li>
                  <Link to="/login" className="transition-colors hover:text-[#00E676]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition-colors hover:text-[#00E676]">
                    Become a Match Conductor
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="transition-colors hover:text-[#00E676]">
                    Profile &amp; Settings
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* COPYRIGHT */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-6 text-center text-xs text-gray-600 sm:flex-row sm:text-left">

            <span>
              © {new Date().getFullYear()} CricketBuzz. All rights reserved.
            </span>

            <div className="flex items-center gap-2">
              <span>Built for cricket lovers</span>
              <span className="text-[#00E676]">●</span>
              <span className="text-red-400">Live cricket updates</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
