import { ENVIRONMENTS } from '../config';

/**
 * Segmented tab switcher for Development, Staging, and Production environments.
 */
export default function EnvironmentTabs({ activeEnv, onChange }) {
  return (
    <div className="env-tabs" role="tablist" aria-label="Environments">
      {ENVIRONMENTS.map((env) => {
        const isActive = env.key === activeEnv;
        return (
          <button
            key={env.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(env.key)}
            className={`env-tab${isActive ? ' active' : ''}`}
          >
            <span className="env-dot" style={{ backgroundColor: env.color }} />
            <span>{env.label}</span>
          </button>
        );
      })}
    </div>
  );
}
