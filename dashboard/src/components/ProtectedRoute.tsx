import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@contexts/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { token, role } = useAuthStore();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && role !== requiredRole && role !== 'ADMIN_SUPER') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
