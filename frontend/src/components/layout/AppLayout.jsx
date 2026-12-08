import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { History, LogOut, Search, Settings } from 'lucide-react';
import { http } from '../../lib/http.js';
import Logo from '../ui/Logo.jsx';
import ThemeToggle from '../ui/ThemeToggle.jsx';

const NAV = [
  { to: '/', label: 'New search', icon: Search, end: true },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <Logo size={34} />
      <div className="leading-none">
        <div className="font-display text-lg font-bold tracking-tight">Zyro</div>
        <div className="mt-1 text-xs text-muted">Lead Finder</div>
      </div>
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
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      {/* Desktop: sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface p-5 md:flex">
        <Wordmark />
        <nav className="mt-9 flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-accent-soft font-semibold text-accent'
                    : 'font-medium text-muted hover:bg-raised hover:text-ink'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={logout}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile: top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/90 px-4 py-2.5 backdrop-blur md:hidden">
        <Wordmark />
        <div className="flex items-center">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="grid size-11 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 pb-28 md:px-10 md:py-10 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile: bottom nav */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-surface/90 backdrop-blur md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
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