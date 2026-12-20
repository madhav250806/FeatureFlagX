import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { clone, delay, mockApiKeys, mockProjects, recordMockAudit } from '../mock/mockData';

function generateSecretKey(env) {
  const prefix = env === 'PROD' ? 'ffx_prd_' : env === 'STAGING' ? 'ffx_stg_' : 'ffx_dev_';
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let secret = '';
  for (let i = 0; i < 28; i += 1) {
    secret += chars[Math.floor(Math.random() * chars.length)];
  }
  const fullKey = `${prefix}${secret}`;
  const maskedKey = `${prefix}••••••••••••${secret.slice(-4)}`;
  return { fullKey, maskedKey };
}

/**
 * Lists masked API keys for a given project.
 */
export async function getApiKeys(projectId) {
  if (USE_MOCK) {
    await delay();
    const keys = mockApiKeys.filter((k) => k.projectId === projectId);
    return clone(keys);
  }

  const { data } = await axiosClient.get(`/projects/${projectId}/api-keys`);
  return data;
}

/**
 * Creates a new API key for a project & environment.
 * Returns the key record plus `plainTextKey` (shown once to the user).
 */
export async function createApiKey(projectId, payload) {
  if (USE_MOCK) {
    await delay();
    const project = mockProjects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');

    const { fullKey, maskedKey } = generateSecretKey(payload.environment);

    let creatorName = 'Aarav Mehta';
    try {
      const stored = localStorage.getItem('ffx_user');
      if (stored) creatorName = JSON.parse(stored).name || creatorName;
    } catch {
      // ignore
    }

    const record = {
      id: `key-${Date.now()}`,
      projectId,
      name: payload.name.trim(),
      environment: payload.environment,
      maskedKey,
      createdBy: creatorName,
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
    };

    mockApiKeys.unshift(record);
    recordMockAudit({
      action: 'CREATED_KEY',
      entity: record.name,
      entityType: 'API_KEY',
      environment: record.environment,
      details: `Generated API key "${record.name}" for ${project.name} (${record.environment}).`,
    });

    return clone({ ...record, plainTextKey: fullKey });
  }

  const { data } = await axiosClient.post(`/projects/${projectId}/api-keys`, payload);
  return data;
}

/**
 * Revokes an API key by id.
 */
export async function revokeApiKey(keyId) {
  if (USE_MOCK) {
    await delay();
    const idx = mockApiKeys.findIndex((k) => k.id === keyId);
    if (idx === -1) throw new Error('API key not found.');
    const [removed] = mockApiKeys.splice(idx, 1);

    recordMockAudit({
      action: 'REVOKED_KEY',
      entity: removed.name,
      entityType: 'API_KEY',
      environment: removed.environment,
      details: `Revoked API key "${removed.name}" (${removed.environment}).`,
    });

    return { success: true };
  }

  const { data } = await axiosClient.delete(`/api-keys/${keyId}`);
  return data;
}
