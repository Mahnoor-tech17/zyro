import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { History, LogOut, Search, Settings } from 'lucide-react';
import { http } from '../../lib/http.js';

const NAV = [
  { to: '/', label: 'New search', icon: Search, end: true },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Wordmark() {
  return (
    <div className="font-display text-lg font-bold tracking-tight">
      Zyro <span className="font-medium text-muted">Lead Finder</span>
    </div>
  );
}

export default function AppLayout() {
  const nav = useNavigate();
  const qc = useQueryClient();

  async function logout() {
    try {
      await http.post('/auth/logout');
    } finally {
      qc.clear();
      nav('/login', { replace: true });
    }
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      {/* Desktop: sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface p-5 md:flex">
        <Wordmark />
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                  isActive ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={logout}
          className="mt-auto flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:text-ink"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      {/* Mobile: top bar */}
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
        <Wordmark />
        <button
          type="button"
          onClick={logout}
          aria-label="Sign out"
          className="grid size-11 place-items-center rounded-lg text-muted hover:text-ink"
        >
          <LogOut size={18} />
        </button>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 pb-28 md:px-10 md:py-10 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile: bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-3 border-t border-line bg-surface md:hidden">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                isActive ? 'text-accent' : 'text-muted'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
