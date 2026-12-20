import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { USE_MOCK } from '../config';
import { getInitials } from '../utils/formatters';

function getPageTitle(pathname) {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/projects/')) return 'Project Flags';
  if (pathname.startsWith('/projects')) return 'Projects';
  if (pathname.startsWith('/flags/')) return 'Flag Configuration';
  if (pathname.startsWith('/audit-logs')) return 'Audit Logs';
  if (pathname.startsWith('/api-keys')) return 'API Keys';
  if (pathname.startsWith('/analytics')) return 'Analytics';
  return 'FeatureFlagX';
}

/**
 * Top bar showing current section title, mode badge, user profile, and logout button.
 */
export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={19} />
        </button>
        <h2 className="navbar-title">{getPageTitle(location.pathname)}</h2>
      </div>

      <div className="navbar-right">
        <span className={`env-mode-pill${USE_MOCK ? '' : ' live'}`}>
          <span className="env-mode-dot" />
          {USE_MOCK ? 'Mock Mode' : 'Live API'}
        </span>

        {user && (
          <div className="user-chip" title={`${user.name} (${user.role})`}>
            <span className="user-avatar">{getInitials(user.name)}</span>
            <span className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role}</span>
            </span>
          </div>
        )}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}
