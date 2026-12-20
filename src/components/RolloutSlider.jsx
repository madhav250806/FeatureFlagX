const PRESETS = [5, 20, 50, 100];

/**
 * Percentage rollout slider with quick preset buttons (5%, 20%, 50%, 100%).
 */
export default function RolloutSlider({ value = 0, onChange, disabled = false }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0));
  const trackBackground = `linear-gradient(to right, #2563eb 0%, #2563eb ${safeValue}%, #e2e8f0 ${safeValue}%, #e2e8f0 100%)`;

  return (
    <div className="rollout-control">
      <div className="rollout-header">
        <span className="form-label">Traffic rollout percentage</span>
        <span className="rollout-value">{safeValue}%</span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={safeValue}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rollout-slider"
        style={{ background: trackBackground }}
        aria-label="Rollout percentage"
      />

      <div className="rollout-presets">
        <span className="text-sm text-muted">Quick select:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={disabled}
            onClick={() => onChange(preset)}
            className={`preset-btn${safeValue === preset ? ' active' : ''}`}
          >
            {preset}%
          </button>
        ))}
      </div>
    </div>
  );
}
