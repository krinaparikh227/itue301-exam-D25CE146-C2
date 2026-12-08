import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getRoleDefaultRoute(role) {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/my-appointments';
}

export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo,
}) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo || getRoleDefaultRoute(role)} replace />;
  }

  return children ?? <Outlet />;
}
