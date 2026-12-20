import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Guards authenticated routes and optionally restricts access to specific roles.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="card card-padded" style={{ maxWidth: 520, margin: '48px auto', textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>Access Restricted</h2>
        <p className="text-secondary">
          Your current role (<strong>{role}</strong>) does not have permission to view this section.
          Please contact a workspace administrator if you need access.
        </p>
      </div>
    );
  }

  return children;
}
