/**
 * Formats an ISO timestamp into a readable relative time string (e.g., "2h ago").
 */
export function formatRelativeTime(isoString) {
  if (!isoString) return 'Never';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats an ISO timestamp into a compact absolute date and time.
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats large integer numbers with thousands separators.
 */
export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(num || 0);
}

/**
 * Extracts initials from a user's full name for avatar pills.
 */
export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

/**
 * Maps audit actions to human-friendly labels and badge variants.
 */
export function getActionMeta(action) {
  const map = {
    TOGGLED_ON: { label: 'Enabled', variant: 'success' },
    TOGGLED_OFF: { label: 'Disabled', variant: 'warning' },
    UPDATED_ROLLOUT: { label: 'Rollout Updated', variant: 'info' },
    UPDATED_RULES: { label: 'Rules Updated', variant: 'info' },
    CREATED_FLAG: { label: 'Created Flag', variant: 'primary' },
    UPDATED_FLAG: { label: 'Updated Flag', variant: 'neutral' },
    ARCHIVED_FLAG: { label: 'Archived Flag', variant: 'warning' },
    RESTORED_FLAG: { label: 'Restored Flag', variant: 'success' },
    DELETED_FLAG: { label: 'Deleted Flag', variant: 'danger' },
    CREATED_PROJECT: { label: 'Created Project', variant: 'primary' },
    ADDED_MEMBER: { label: 'Added Member', variant: 'success' },
    UPDATED_MEMBER_ROLE: { label: 'Role Changed', variant: 'info' },
    REMOVED_MEMBER: { label: 'Removed Member', variant: 'danger' },
    CREATED_KEY: { label: 'Key Generated', variant: 'primary' },
    REVOKED_KEY: { label: 'Key Revoked', variant: 'danger' },
  };
  return map[action] || { label: action || 'Updated', variant: 'neutral' };
}

/**
 * Extracts a clean error message from an Axios error or plain Error.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    fallback
  );
}
