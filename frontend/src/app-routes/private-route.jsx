import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { http } from '../lib/http.js';

// Login ke baghair andar nahi: /api/auth/me se pata chalta hai
export default function PrivateRoute() {
  const { isLoading, isError } = useQuery({
    queryKey: ['me'],
    queryFn: () => http.get('/auth/me').then((r) => r.data),
    retry: false,
    staleTime: 60_000,
  });

  if (isLoading) {
    return <div className="grid min-h-dvh place-items-center text-sm text-muted">Loading…</div>;
  }
  if (isError) return <Navigate to="/login" replace />;
  return <Outlet />;
}
