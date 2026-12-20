import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  ScrollText,
  KeyRound,
  BarChart3,
  Flag,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { USE_MOCK } from '../config';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { to: '/api-keys', label: 'API Keys', icon: KeyRound, adminOnly: true },
];

/**
 * Primary left navigation sidebar; collapses into a slide-over drawer on mobile.
 */
export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();

  return (
    <>
      <div
        className={`sidebar-backdrop${open ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-header">
          <NavLink to="/dashboard" className="brand" onClick={onClose}>
            <span className="brand-icon">
              <Flag size={18} strokeWidth={2.4} />
            </span>
            <span>
              Feature<span className="brand-accent">FlagX</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="btn btn-ghost btn-icon sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section-label">Workspace</div>
          {navItems
            .filter((item) => !item.adminOnly || isAdmin)
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-card">
            <strong>{USE_MOCK ? 'Mock Data Active' : 'Connected to Live API'}</strong>
            <span>
              {USE_MOCK
                ? 'Switch USE_MOCK in src/config.js to connect to your backend.'
                : 'Requests are sent via Axios with JWT authentication.'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
