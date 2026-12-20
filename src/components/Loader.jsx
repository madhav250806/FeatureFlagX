/**
 * Reusable centered loading spinner with optional message.
 */
export default function Loader({ message = 'Loading...', fullScreen = false, inline = false }) {
  if (inline) {
    return <span className="spinner spinner-sm" aria-label={message} />;
  }

  return (
    <div className={`loader-wrap${fullScreen ? ' full' : ''}`} role="status" aria-live="polite">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
}
