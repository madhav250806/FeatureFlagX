// Central application configuration.
// Set USE_MOCK to false to connect to the live FeatureFlagX backend API.
export const USE_MOCK = true;

// Backend base URL sourced from Vite environment variable with local default.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

// Simulated network latency (ms) when running in mock mode.
export const MOCK_DELAY_MS = 280;

// Supported environments shared across tabs, flags, API keys, and analytics.
export const ENVIRONMENTS = [
  { key: 'DEV', label: 'Development', shortLabel: 'Dev', color: '#2563eb' },
  { key: 'STAGING', label: 'Staging', shortLabel: 'Staging', color: '#d97706' },
  { key: 'PROD', label: 'Production', shortLabel: 'Prod', color: '#059669' },
];

// Supported RBAC roles.
export const ROLES = ['ADMIN', 'DEVELOPER', 'VIEWER'];

// Targeting rule metadata for the rule builder UI.
export const RULE_ATTRIBUTES = ['role', 'plan', 'country', 'email', 'appVersion', 'userId'];
export const RULE_OPERATORS = [
  { value: 'equals', label: 'equals' },
  { value: 'not_equals', label: 'does not equal' },
  { value: 'in', label: 'is in (comma-separated)' },
  { value: 'not_in', label: 'is not in (comma-separated)' },
  { value: 'contains', label: 'contains' },
  { value: 'starts_with', label: 'starts with' },
];
