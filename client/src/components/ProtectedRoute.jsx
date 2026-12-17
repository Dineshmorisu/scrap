import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';
import { getDashboardPath } from '../utils/formatters';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-app">
        <Loader />
      </div>
    );
  }

  if (!user) {
    const isAdminOnly = allowedRoles?.length === 1 && allowedRoles[0] === 'admin';
    return <Navigate to={isAdminOnly ? '/admin/login' : '/login'} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
