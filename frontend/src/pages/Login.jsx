import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, errorCode } from '../lib/http.js';
import Button from '../components/ui/Button.jsx';
import Logo from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { cardCls, inputCls, labelCls } from '../components/ui/styles.js';

// Signal arcs: ek shehar se phailti hui WhatsApp leads. Narangi nuqte = mile hue businesses.
function Signal() {
  const rings = [70, 130, 190, 250, 310, 370];
  const leads = [[318, 252], [236, 310], [352, 168], [150, 342]];
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -right-20 -bottom-20 size-[32rem] text-[#4cc9e6]"
    >
      {rings.map((r, i) => (
        <circle key={r} cx="400" cy="400" r={r} stroke="currentColor" strokeWidth="1.5" strokeOpacity={0.55 - i * 0.07} />
      ))}
      {leads.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="13" fill="#ff8a4c" fillOpacity="0.18" />
          <circle cx={x} cy={y} r="5.5" fill="#ff8a4c" />
        </g>
      ))}
    </svg>
  );
}

export default function Login() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const login = useMutation({
    mutationFn: () => http.post('/auth/login', { email, password }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
      nav('/', { replace: true });
    },
    onError: (err) => {
      const code = errorCode(err);
      if (code === 'INVALID_CREDENTIALS') setError('Email or password is wrong.');
      else if (code === 'RATE_LIMITED') setError('Too many attempts. Try again in 15 minutes.');
      else setError('Cannot reach the server. Check that the backend is running.');
    },
  });

  function submit(e) {
    e.preventDefault();
    setError('');
    login.mutate();
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-[var(--panel)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2.5">
          <Logo size={36} />
          <span className="font-display text-xl font-bold tracking-tight">Zyro</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-tight">
            Find businesses that already use WhatsApp.
          </h1>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-white/70">
            Pick a city and a niche. Zyro checks their websites, rules out chatbots and hands you a clean list to export.
          </p>
        </div>
        <Signal />
      </section>

      {/* Form */}
      <main className="relative grid min-h-dvh place-items-center p-4 lg:min-h-0">
        <div className="absolute top-3 right-3">
          <ThemeToggle compact />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo size={36} />
            <span className="font-display text-xl font-bold tracking-tight">Zyro Lead Finder</span>
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight">Sign in</h2>
          <p className="mt-1 mb-6 text-sm text-muted">Use your admin account to continue.</p>

          <form onSubmit={submit} className={`${cardCls} space-y-4`}>
            <div>
              <label htmlFor="email" className={labelCls}>Email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="password" className={labelCls}>Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={login.isPending}>
              {login.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}