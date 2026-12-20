/**
 * Accessible ON/OFF switch for toggling feature flags.
 */
export default function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  showLabel = true,
  ariaLabel = 'Toggle feature flag',
}) {
  return (
    <span className="toggle-wrapper">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        className={`toggle${checked ? ' on' : ''}`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-thumb" />
      </button>
      {showLabel && (
        <span className={`toggle-label ${checked ? 'on' : 'off'}`}>
          {checked ? 'ON' : 'OFF'}
        </span>
      )}
    </span>
  );
}
