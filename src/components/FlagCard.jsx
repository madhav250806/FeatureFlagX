import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ToggleSwitch from './ToggleSwitch';
import { formatRelativeTime } from '../utils/formatters';

/**
 * Compact card representation of a feature flag (used on mobile layouts and summaries).
 */
export default function FlagCard({ flag, env, onToggle, readOnly = false }) {
  const envConfig = flag.envConfig || flag.environments?.[env] || {
    enabled: false,
    rolloutPercentage: 0,
    updatedAt: flag.updatedAt,
  };

  return (
    <div className="flag-card">
      <div className="flag-card-top">
        <div>
          <Link to={`/flags/${flag.id}?env=${env}`} className="flag-name-link">
            {flag.name}
          </Link>
          <div className="mt-1 flex-center" style={{ flexWrap: 'wrap' }}>
            <span className="key-pill">{flag.key}</span>
            {flag.archived && <span className="badge badge-warning">Archived</span>}
          </div>
        </div>

        <ToggleSwitch
          checked={Boolean(envConfig.enabled)}
          disabled={readOnly || flag.archived}
          onChange={(nextVal) => onToggle(flag, nextVal)}
          ariaLabel={`Toggle ${flag.name}`}
        />
      </div>

      {flag.description && <p className="flag-card-desc">{flag.description}</p>}

      <div className="progress-inline">
        <div className="progress-track">
          <div
            className={`progress-fill${envConfig.enabled ? '' : ' off'}`}
            style={{ width: `${envConfig.rolloutPercentage || 0}%` }}
          />
        </div>
        <span className="progress-pct">{envConfig.rolloutPercentage || 0}%</span>
      </div>

      <div className="flag-card-footer">
        <span>Updated {formatRelativeTime(envConfig.updatedAt || flag.updatedAt)}</span>
        <Link to={`/flags/${flag.id}?env=${env}`} className="btn btn-ghost btn-sm">
          Details <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
