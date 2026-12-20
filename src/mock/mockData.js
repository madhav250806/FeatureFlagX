import { MOCK_DELAY_MS } from '../config';

/**
 * Simulated async delay for mock API calls so loading states are visible.
 */
export function delay(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Deep clone helper so callers cannot accidentally mutate store internals.
 */
export function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

/**
 * Generates an ISO timestamp relative to now.
 */
function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Seeded user accounts for mock authentication.
export const mockUsers = [
  {
    id: 'usr-1',
    name: 'Aarav Mehta',
    email: 'admin@featureflagx.io',
    password: 'password123',
    role: 'ADMIN',
  },
  {
    id: 'usr-2',
    name: 'Priya Nair',
    email: 'dev@featureflagx.io',
    password: 'password123',
    role: 'DEVELOPER',
  },
  {
    id: 'usr-3',
    name: 'Jordan Lee',
    email: 'viewer@featureflagx.io',
    password: 'password123',
    role: 'VIEWER',
  },
];

// Seeded projects (2 projects with team members).
export const mockProjects = [
  {
    id: 'proj-1',
    name: 'E-Commerce Web App',
    key: 'ecommerce-web',
    description:
      'Customer-facing storefront covering catalog browsing, cart, checkout, and promotional banners.',
    createdAt: hoursAgo(24 * 45),
    updatedAt: hoursAgo(2),
    members: [
      { id: 'mem-1', userId: 'usr-1', name: 'Aarav Mehta', email: 'admin@featureflagx.io', role: 'ADMIN', addedAt: hoursAgo(24 * 45) },
      { id: 'mem-2', userId: 'usr-2', name: 'Priya Nair', email: 'dev@featureflagx.io', role: 'DEVELOPER', addedAt: hoursAgo(24 * 30) },
      { id: 'mem-3', userId: 'usr-3', name: 'Jordan Lee', email: 'viewer@featureflagx.io', role: 'VIEWER', addedAt: hoursAgo(24 * 12) },
    ],
  },
  {
    id: 'proj-2',
    name: 'Mobile Checkout Service',
    key: 'mobile-checkout',
    description:
      'Cross-platform mobile SDK and payment orchestration API powering iOS and Android purchases.',
    createdAt: hoursAgo(24 * 32),
    updatedAt: hoursAgo(5),
    members: [
      { id: 'mem-4', userId: 'usr-1', name: 'Aarav Mehta', email: 'admin@featureflagx.io', role: 'ADMIN', addedAt: hoursAgo(24 * 32) },
      { id: 'mem-5', userId: 'usr-2', name: 'Priya Nair', email: 'dev@featureflagx.io', role: 'DEVELOPER', addedAt: hoursAgo(24 * 20) },
      { id: 'mem-6', userId: 'usr-4', name: 'Sofia Chen', email: 'sofia.chen@featureflagx.io', role: 'DEVELOPER', addedAt: hoursAgo(24 * 9) },
    ],
  },
];

// Seeded feature flags (8 flags across 2 projects, each with DEV, STAGING, PROD configs).
export const mockFlags = [
  {
    id: 'flag-1',
    projectId: 'proj-1',
    name: 'Dark Mode',
    key: 'dark_mode',
    description: 'Enables the adaptive dark color palette across storefront pages and user settings.',
    archived: false,
    evaluations: 48200,
    updatedAt: hoursAgo(1.5),
    createdAt: hoursAgo(24 * 40),
    environments: {
      DEV: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [],
        updatedAt: hoursAgo(10),
      },
      STAGING: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [{ id: 'rule-1', attribute: 'role', operator: 'in', value: 'admin,beta_tester' }],
        updatedAt: hoursAgo(6),
      },
      PROD: {
        enabled: true,
        rolloutPercentage: 50,
        rules: [{ id: 'rule-2', attribute: 'plan', operator: 'equals', value: 'pro' }],
        updatedAt: hoursAgo(1.5),
      },
    },
  },
  {
    id: 'flag-2',
    projectId: 'proj-1',
    name: 'Online Payment',
    key: 'online_payment',
    description: 'Activates instant card, UPI, and wallet payments via the new payment gateway.',
    archived: false,
    evaluations: 63450,
    updatedAt: hoursAgo(3),
    createdAt: hoursAgo(24 * 38),
    environments: {
      DEV: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [],
        updatedAt: hoursAgo(24),
      },
      STAGING: {
        enabled: true,
        rolloutPercentage: 80,
        rules: [{ id: 'rule-3', attribute: 'country', operator: 'in', value: 'IN,US,GB' }],
        updatedAt: hoursAgo(12),
      },
      PROD: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [{ id: 'rule-4', attribute: 'country', operator: 'not_in', value: 'XX' }],
        updatedAt: hoursAgo(3),
      },
    },
  },
  {
    id: 'flag-3',
    projectId: 'proj-1',
    name: 'Special Offers',
    key: 'special_offers',
    description: 'Displays seasonal promo banners and dynamic bundle discounts on product detail pages.',
    archived: false,
    evaluations: 39120,
    updatedAt: hoursAgo(5),
    createdAt: hoursAgo(24 * 25),
    environments: {
      DEV: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [],
        updatedAt: hoursAgo(18),
      },
      STAGING: {
        enabled: true,
        rolloutPercentage: 50,
        rules: [{ id: 'rule-5', attribute: 'plan', operator: 'in', value: 'free,starter' }],
        updatedAt: hoursAgo(9),
      },
      PROD: {
        enabled: false,
        rolloutPercentage: 20,
        rules: [{ id: 'rule-6', attribute: 'country', operator: 'equals', value: 'US' }],
        updatedAt: hoursAgo(5),
      },
    },
  },
  {
    id: 'flag-4',
    projectId: 'proj-1',
    name: 'New Checkout Flow',
    key: 'new_checkout_flow',
    description: 'Streamlined one-page checkout experience with saved addresses and inline validation.',
    archived: false,
    evaluations: 28760,
    updatedAt: hoursAgo(8),
    createdAt: hoursAgo(24 * 21),
    environments: {
      DEV: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [],
        updatedAt: hoursAgo(20),
      },
      STAGING: {
        enabled: true,
        rolloutPercentage: 60,
        rules: [],
        updatedAt: hoursAgo(11),
      },
      PROD: {
        enabled: true,
        rolloutPercentage: 20,
        rules: [{ id: 'rule-7', attribute: 'role', operator: 'equals', value: 'beta' }],
        updatedAt: hoursAgo(8),
      },
    },
  },
  {
    id: 'flag-5',
    projectId: 'proj-1',
    name: 'AI Recommendations',
    key: 'ai_recommendations',
    description: 'Shows personalized product suggestions powered by the real-time ranking model.',
    archived: true,
    evaluations: 11240,
    updatedAt: hoursAgo(48),
    createdAt: hoursAgo(24 * 35),
    environments: {
      DEV: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: hoursAgo(48) },
      STAGING: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: hoursAgo(48) },
      PROD: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: hoursAgo(48) },
    },
  },
  {
    id: 'flag-6',
    projectId: 'proj-2',
    name: 'Express Shipping',
    key: 'express_shipping',
    description: 'Exposes same-day courier options and dynamic ETA badges in mobile checkout.',
    archived: false,
    evaluations: 22980,
    updatedAt: hoursAgo(4),
    createdAt: hoursAgo(24 * 27),
    environments: {
      DEV: { enabled: true, rolloutPercentage: 100, rules: [], updatedAt: hoursAgo(15) },
      STAGING: { enabled: true, rolloutPercentage: 50, rules: [], updatedAt: hoursAgo(7) },
      PROD: {
        enabled: true,
        rolloutPercentage: 35,
        rules: [{ id: 'rule-8', attribute: 'plan', operator: 'equals', value: 'enterprise' }],
        updatedAt: hoursAgo(4),
      },
    },
  },
  {
    id: 'flag-7',
    projectId: 'proj-2',
    name: 'Biometric Login',
    key: 'biometric_login',
    description: 'Allows Face ID and fingerprint verification for quick authentication and checkout confirmation.',
    archived: false,
    evaluations: 31540,
    updatedAt: hoursAgo(6),
    createdAt: hoursAgo(24 * 19),
    environments: {
      DEV: { enabled: true, rolloutPercentage: 100, rules: [], updatedAt: hoursAgo(16) },
      STAGING: {
        enabled: true,
        rolloutPercentage: 100,
        rules: [{ id: 'rule-9', attribute: 'appVersion', operator: 'starts_with', value: '4.' }],
        updatedAt: hoursAgo(10),
      },
      PROD: {
        enabled: true,
        rolloutPercentage: 75,
        rules: [{ id: 'rule-10', attribute: 'appVersion', operator: 'starts_with', value: '4.' }],
        updatedAt: hoursAgo(6),
      },
    },
  },
  {
    id: 'flag-8',
    projectId: 'proj-2',
    name: 'Loyalty Rewards',
    key: 'loyalty_rewards',
    description: 'Enables points redemption slider and cashback preview inside the mobile cart.',
    archived: false,
    evaluations: 14890,
    updatedAt: hoursAgo(12),
    createdAt: hoursAgo(24 * 14),
    environments: {
      DEV: { enabled: true, rolloutPercentage: 100, rules: [], updatedAt: hoursAgo(14) },
      STAGING: { enabled: false, rolloutPercentage: 25, rules: [], updatedAt: hoursAgo(13) },
      PROD: { enabled: false, rolloutPercentage: 5, rules: [], updatedAt: hoursAgo(12) },
    },
  },
];

// Seeded API keys per project & environment (stored masked; newly generated keys reveal raw value once).
export const mockApiKeys = [
  {
    id: 'key-1',
    projectId: 'proj-1',
    name: 'Storefront Dev SDK Key',
    environment: 'DEV',
    maskedKey: 'ffx_dev_••••••••••••8f2a',
    createdBy: 'Aarav Mehta',
    createdAt: hoursAgo(24 * 35),
    lastUsedAt: hoursAgo(0.4),
  },
  {
    id: 'key-2',
    projectId: 'proj-1',
    name: 'Storefront Staging Key',
    environment: 'STAGING',
    maskedKey: 'ffx_stg_••••••••••••3c91',
    createdBy: 'Aarav Mehta',
    createdAt: hoursAgo(24 * 30),
    lastUsedAt: hoursAgo(2.2),
  },
  {
    id: 'key-3',
    projectId: 'proj-1',
    name: 'Storefront Production Key',
    environment: 'PROD',
    maskedKey: 'ffx_prd_••••••••••••7d4e',
    createdBy: 'Aarav Mehta',
    createdAt: hoursAgo(24 * 28),
    lastUsedAt: hoursAgo(0.1),
  },
  {
    id: 'key-4',
    projectId: 'proj-2',
    name: 'Mobile SDK Dev Key',
    environment: 'DEV',
    maskedKey: 'ffx_dev_••••••••••••5b10',
    createdBy: 'Aarav Mehta',
    createdAt: hoursAgo(24 * 22),
    lastUsedAt: hoursAgo(1.0),
  },
  {
    id: 'key-5',
    projectId: 'proj-2',
    name: 'Mobile SDK Production Key',
    environment: 'PROD',
    maskedKey: 'ffx_prd_••••••••••••9a6f',
    createdBy: 'Aarav Mehta',
    createdAt: hoursAgo(24 * 18),
    lastUsedAt: hoursAgo(0.2),
  },
];

// Seeded audit logs covering multiple users, actions, entities, and timestamps.
export const mockAuditLogs = [
  {
    id: 'aud-1',
    user: 'Aarav Mehta',
    action: 'UPDATED_ROLLOUT',
    entity: 'dark_mode',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Increased rollout percentage from 20% to 50% in Production.',
    timestamp: hoursAgo(1.5),
  },
  {
    id: 'aud-2',
    user: 'Priya Nair',
    action: 'TOGGLED_ON',
    entity: 'online_payment',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Enabled online_payment flag in Production.',
    timestamp: hoursAgo(3),
  },
  {
    id: 'aud-3',
    user: 'Aarav Mehta',
    action: 'UPDATED_RULES',
    entity: 'express_shipping',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Added targeting rule: plan equals enterprise.',
    timestamp: hoursAgo(4),
  },
  {
    id: 'aud-4',
    user: 'Priya Nair',
    action: 'TOGGLED_OFF',
    entity: 'special_offers',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Disabled special_offers flag in Production after promo window ended.',
    timestamp: hoursAgo(5),
  },
  {
    id: 'aud-5',
    user: 'Sofia Chen',
    action: 'UPDATED_ROLLOUT',
    entity: 'biometric_login',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Increased rollout percentage from 50% to 75% in Production.',
    timestamp: hoursAgo(6),
  },
  {
    id: 'aud-6',
    user: 'Priya Nair',
    action: 'UPDATED_RULES',
    entity: 'new_checkout_flow',
    entityType: 'FLAG',
    environment: 'PROD',
    details: 'Set targeting rule: role equals beta.',
    timestamp: hoursAgo(8),
  },
  {
    id: 'aud-7',
    user: 'Aarav Mehta',
    action: 'CREATED_FLAG',
    entity: 'loyalty_rewards',
    entityType: 'FLAG',
    environment: 'DEV',
    details: 'Created feature flag loyalty_rewards in Mobile Checkout Service.',
    timestamp: hoursAgo(12),
  },
  {
    id: 'aud-8',
    user: 'Aarav Mehta',
    action: 'CREATED_KEY',
    entity: 'Mobile SDK Production Key',
    entityType: 'API_KEY',
    environment: 'PROD',
    details: 'Generated new API key for Mobile Checkout Service (PROD).',
    timestamp: hoursAgo(18),
  },
  {
    id: 'aud-9',
    user: 'Aarav Mehta',
    action: 'ADDED_MEMBER',
    entity: 'sofia.chen@featureflagx.io',
    entityType: 'TEAM',
    environment: null,
    details: 'Added Sofia Chen to Mobile Checkout Service as DEVELOPER.',
    timestamp: hoursAgo(24),
  },
  {
    id: 'aud-10',
    user: 'Priya Nair',
    action: 'TOGGLED_ON',
    entity: 'dark_mode',
    entityType: 'FLAG',
    environment: 'STAGING',
    details: 'Enabled dark_mode flag in Staging.',
    timestamp: hoursAgo(30),
  },
  {
    id: 'aud-11',
    user: 'Aarav Mehta',
    action: 'ARCHIVED_FLAG',
    entity: 'ai_recommendations',
    entityType: 'FLAG',
    environment: null,
    details: 'Archived ai_recommendations pending v2 ranking model.',
    timestamp: hoursAgo(48),
  },
  {
    id: 'aud-12',
    user: 'Priya Nair',
    action: 'UPDATED_RULES',
    entity: 'special_offers',
    entityType: 'FLAG',
    environment: 'STAGING',
    details: 'Added targeting rule: plan in free,starter.',
    timestamp: hoursAgo(54),
  },
  {
    id: 'aud-13',
    user: 'Aarav Mehta',
    action: 'CREATED_KEY',
    entity: 'Storefront Production Key',
    entityType: 'API_KEY',
    environment: 'PROD',
    details: 'Generated new API key for E-Commerce Web App (PROD).',
    timestamp: hoursAgo(72),
  },
  {
    id: 'aud-14',
    user: 'Sofia Chen',
    action: 'TOGGLED_ON',
    entity: 'biometric_login',
    entityType: 'FLAG',
    environment: 'STAGING',
    details: 'Enabled biometric_login in Staging for QA testing.',
    timestamp: hoursAgo(80),
  },
  {
    id: 'aud-15',
    user: 'Aarav Mehta',
    action: 'CREATED_PROJECT',
    entity: 'mobile-checkout',
    entityType: 'PROJECT',
    environment: null,
    details: 'Created project Mobile Checkout Service.',
    timestamp: hoursAgo(96),
  },
  {
    id: 'aud-16',
    user: 'Priya Nair',
    action: 'UPDATED_ROLLOUT',
    entity: 'online_payment',
    entityType: 'FLAG',
    environment: 'STAGING',
    details: 'Adjusted rollout percentage from 50% to 80% in Staging.',
    timestamp: hoursAgo(110),
  },
  {
    id: 'aud-17',
    user: 'Aarav Mehta',
    action: 'UPDATED_FLAG',
    entity: 'new_checkout_flow',
    entityType: 'FLAG',
    environment: null,
    details: 'Updated description for new_checkout_flow.',
    timestamp: hoursAgo(124),
  },
  {
    id: 'aud-18',
    user: 'Aarav Mehta',
    action: 'CREATED_PROJECT',
    entity: 'ecommerce-web',
    entityType: 'PROJECT',
    environment: null,
    details: 'Created project E-Commerce Web App.',
    timestamp: hoursAgo(150),
  },
];

// Daily evaluations over the last 7 days for dashboard line chart.
export const mockEvaluationsTrend = [
  { date: daysAgo(6), evaluations: 28400 },
  { date: daysAgo(5), evaluations: 33920 },
  { date: daysAgo(4), evaluations: 31150 },
  { date: daysAgo(3), evaluations: 42680 },
  { date: daysAgo(2), evaluations: 48910 },
  { date: daysAgo(1), evaluations: 52340 },
  { date: daysAgo(0), evaluations: 58720 },
];

/**
 * Utility to append a new audit log entry in mock mode whenever mutations occur.
 */
export function recordMockAudit({ action, entity, entityType = 'FLAG', environment = null, details }) {
  let userName = 'Aarav Mehta';
  try {
    const rawUser = localStorage.getItem('ffx_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.name) userName = parsed.name;
    }
  } catch {
    // Fallback to default user name
  }

  const entry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    user: userName,
    action,
    entity,
    entityType,
    environment,
    details,
    timestamp: new Date().toISOString(),
  };
  mockAuditLogs.unshift(entry);
  return entry;
}

/**
 * Computes live analytics summary from the current in-memory mock flags & projects.
 */
export function buildMockAnalyticsSummary() {
  const activeFlags = mockFlags.filter((f) => !f.archived);
  const enabledInProd = activeFlags.filter((f) => f.environments.PROD.enabled).length;
  const disabledInProd = activeFlags.length - enabledInProd;
  const archivedCount = mockFlags.filter((f) => f.archived).length;

  const evaluationsByFlag = mockFlags
    .map((f) => ({
      id: f.id,
      name: f.name,
      key: f.key,
      evaluations: f.evaluations,
      enabled: f.environments.PROD.enabled,
      rolloutPercentage: f.environments.PROD.rolloutPercentage,
    }))
    .sort((a, b) => b.evaluations - a.evaluations);

  const rolloutProgress = activeFlags.map((f) => ({
    id: f.id,
    projectId: f.projectId,
    name: f.name,
    key: f.key,
    DEV: { enabled: f.environments.DEV.enabled, rolloutPercentage: f.environments.DEV.rolloutPercentage },
    STAGING: { enabled: f.environments.STAGING.enabled, rolloutPercentage: f.environments.STAGING.rolloutPercentage },
    PROD: { enabled: f.environments.PROD.enabled, rolloutPercentage: f.environments.PROD.rolloutPercentage },
  }));

  const latestDay = mockEvaluationsTrend[mockEvaluationsTrend.length - 1];

  return {
    totalProjects: mockProjects.length,
    totalFlags: mockFlags.length,
    enabledFlags: enabledInProd,
    disabledFlags: disabledInProd,
    archivedFlags: archivedCount,
    evaluationsToday: latestDay.evaluations,
    evaluationsTrend: clone(mockEvaluationsTrend),
    evaluationsByFlag,
    flagStatusDistribution: [
      { name: 'Enabled', value: enabledInProd, color: '#2563eb' },
      { name: 'Disabled', value: disabledInProd, color: '#94a3b8' },
      ...(archivedCount > 0 ? [{ name: 'Archived', value: archivedCount, color: '#cbd5e1' }] : []),
    ],
    rolloutProgress,
  };
}
