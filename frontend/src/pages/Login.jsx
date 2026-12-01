import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, errorCode } from '../lib/http.js';
import Button from '../components/ui/Button.jsx';
import { cardCls, inputCls, labelCls } from '../components/ui/styles.js';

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
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-3xl font-bold tracking-tight">Zyro Lead Finder</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Sign in to find businesses with WhatsApp.</p>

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
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
