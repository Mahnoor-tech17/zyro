import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { http } from '../lib/http.js';
import Logo from '../components/ui/Logo.jsx';

// Login ke baghair andar nahi: /api/auth/me se pata chalta hai
export default function PrivateRoute() {
  const { isLoading, isError } = useQuery({
    queryKey: ['me'],
    queryFn: () => http.get('/auth/me').then((r) => r.data),
    retry: false,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
        <div className="animate-pulse">
          <Logo size={44} />
        </div>
      </div>
    );
  }
  if (isError) return <Navigate to="/login" replace />;
  return <Outlet />;
}