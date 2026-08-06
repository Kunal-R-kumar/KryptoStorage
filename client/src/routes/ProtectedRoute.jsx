import { Navigate, Outlet } from 'react-router-dom';
import { Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-6"><Skeleton className="h-40 w-full" /></div>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
