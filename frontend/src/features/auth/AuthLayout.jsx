import { Link } from 'react-router-dom';
import { ShieldCheck, Radio, Trophy, Zap } from 'lucide-react';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-navy-900 lg:grid-cols-12">
      <div className="hidden flex-col justify-between border-r border-navy-700 bg-navy-950 p-10 lg:col-span-5 lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500 text-navy-950">
            <Zap className="h-5 w-5" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-white">
            Cricket<span className="text-accent-500">Buzz</span>
          </span>
        </Link>

        <div className="space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
            Precision live scoring built for modern cricket tournaments.
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Manage teams, conduct tosses, record ball-by-ball commentary, and broadcast live score updates to every viewer instantaneously.
          </p>

          <div className="space-y-4 pt-2">
            {[
              { icon: Radio, title: 'Real-time Socket.IO updates', desc: 'Instant scorecards without page reloads' },
              { icon: Trophy, title: 'Multi-format scoring engine', desc: 'T10, T20, ODI, Test, and Custom Overs' },
              { icon: ShieldCheck, title: 'Verified RBAC & isolation', desc: 'Strict role separation for conductors and admins' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-navy-700 bg-navy-800 text-accent-500">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} CricketBuzz Platform
        </p>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500 text-navy-950">
              <Zap className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Cricket<span className="text-accent-500">Buzz</span>
            </span>
          </Link>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
