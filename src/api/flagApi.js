import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { clone, delay, mockFlags, mockProjects, recordMockAudit } from '../mock/mockData';

/**
 * Lists all flags for a project, scoped with environment info.
 */
export async function getProjectFlags(projectId, env = 'DEV') {
  if (USE_MOCK) {
    await delay();
    const list = mockFlags
      .filter((f) => f.projectId === projectId)
      .map((flag) => ({
        ...flag,
        currentEnv: env,
        envConfig: flag.environments[env] || {
          enabled: false,
          rolloutPercentage: 0,
          rules: [],
          updatedAt: flag.updatedAt,
        },
      }));
    return clone(list);
  }

  const { data } = await axiosClient.get(`/projects/${projectId}/flags`, {
    params: { env },
  });
  return data;
}

/**
 * Fetches a single flag by id including all environments.
 */
export async function getFlagById(flagId) {
  if (USE_MOCK) {
    await delay();
    const flag = mockFlags.find((f) => f.id === flagId);
    if (!flag) {
      const error = new Error('Feature flag not found.');
      error.status = 404;
      throw error;
    }
    const project = mockProjects.find((p) => p.id === flag.projectId);
    return clone({ ...flag, projectName: project?.name || 'Unknown Project' });
  }

  const { data } = await axiosClient.get(`/flags/${flagId}`);
  return data;
}

/**
 * Creates a new feature flag in a project with defaults across all 3 environments.
 */
export async function createFlag(projectId, payload) {
  if (USE_MOCK) {
    await delay();
    const normalizedKey = payload.key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_|_$/g, '');

    const duplicate = mockFlags.some(
      (f) => f.projectId === projectId && f.key === normalizedKey
    );
    if (duplicate) {
      throw new Error(`Flag key "${normalizedKey}" already exists in this project.`);
    }

    const now = new Date().toISOString();
    const newFlag = {
      id: `flag-${Date.now()}`,
      projectId,
      name: payload.name.trim(),
      key: normalizedKey,
      description: (payload.description || '').trim(),
      archived: false,
      evaluations: 0,
      createdAt: now,
      updatedAt: now,
      environments: {
        DEV: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: now },
        STAGING: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: now },
        PROD: { enabled: false, rolloutPercentage: 0, rules: [], updatedAt: now },
      },
    };

    mockFlags.unshift(newFlag);
    recordMockAudit({
      action: 'CREATED_FLAG',
      entity: newFlag.key,
      entityType: 'FLAG',
      environment: 'DEV',
      details: `Created feature flag "${newFlag.name}" (${newFlag.key}).`,
    });

    return clone(newFlag);
  }

  const { data } = await axiosClient.post(`/projects/${projectId}/flags`, payload);
  return data;
}

/**
 * Updates flag metadata (name, description, archived).
 */
export async function updateFlag(flagId, payload) {
  if (USE_MOCK) {
    await delay();
    const flag = mockFlags.find((f) => f.id === flagId);
    if (!flag) throw new Error('Feature flag not found.');

    const wasArchived = flag.archived;
    if (typeof payload.name === 'string') flag.name = payload.name.trim();
    if (typeof payload.description === 'string') flag.description = payload.description.trim();
    if (typeof payload.archived === 'boolean') flag.archived = payload.archived;
    flag.updatedAt = new Date().toISOString();

    let action = 'UPDATED_FLAG';
    let details = `Updated metadata for ${flag.key}.`;
    if (payload.archived === true && !wasArchived) {
      action = 'ARCHIVED_FLAG';
      details = `Archived feature flag ${flag.key}.`;
    } else if (payload.archived === false && wasArchived) {
      action = 'RESTORED_FLAG';
      details = `Restored feature flag ${flag.key} from archive.`;
    }

    recordMockAudit({
      action,
      entity: flag.key,
      entityType: 'FLAG',
      details,
    });

    return clone(flag);
  }

  const { data } = await axiosClient.put(`/flags/${flagId}`, payload);
  return data;
}

/**
 * Updates a flag's configuration for a specific environment (enabled, rolloutPercentage, rules).
 */
export async function updateFlagEnvironment(flagId, env, payload) {
  if (USE_MOCK) {
    await delay(220);
    const flag = mockFlags.find((f) => f.id === flagId);
    if (!flag) throw new Error('Feature flag not found.');

    const current = flag.environments[env] || {
      enabled: false,
      rolloutPercentage: 0,
      rules: [],
    };

    const now = new Date().toISOString();
    const nextConfig = {
      enabled: typeof payload.enabled === 'boolean' ? payload.enabled : current.enabled,
      rolloutPercentage:
        typeof payload.rolloutPercentage === 'number'
          ? payload.rolloutPercentage
          : current.rolloutPercentage,
      rules: Array.isArray(payload.rules) ? payload.rules : current.rules,
      updatedAt: now,
    };

    flag.environments[env] = nextConfig;
    flag.updatedAt = now;

    if (typeof payload.enabled === 'boolean' && payload.enabled !== current.enabled) {
      recordMockAudit({
        action: payload.enabled ? 'TOGGLED_ON' : 'TOGGLED_OFF',
        entity: flag.key,
        entityType: 'FLAG',
        environment: env,
        details: `${payload.enabled ? 'Enabled' : 'Disabled'} ${flag.key} in ${env}.`,
      });
    } else if (
      typeof payload.rolloutPercentage === 'number' &&
      payload.rolloutPercentage !== current.rolloutPercentage
    ) {
      recordMockAudit({
        action: 'UPDATED_ROLLOUT',
        entity: flag.key,
        entityType: 'FLAG',
        environment: env,
        details: `Changed rollout percentage from ${current.rolloutPercentage}% to ${payload.rolloutPercentage}% in ${env}.`,
      });
    } else if (Array.isArray(payload.rules)) {
      recordMockAudit({
        action: 'UPDATED_RULES',
        entity: flag.key,
        entityType: 'FLAG',
        environment: env,
        details: `Updated targeting rules (${payload.rules.length} rule${payload.rules.length === 1 ? '' : 's'}) in ${env}.`,
      });
    }

    return clone(nextConfig);
  }

  const { data } = await axiosClient.put(`/flags/${flagId}/environments/${env}`, payload);
  return data;
}

/**
 * Permanently deletes a feature flag.
 */
export async function deleteFlag(flagId) {
  if (USE_MOCK) {
    await delay();
    const idx = mockFlags.findIndex((f) => f.id === flagId);
    if (idx === -1) throw new Error('Feature flag not found.');
    const [removed] = mockFlags.splice(idx, 1);

    recordMockAudit({
      action: 'DELETED_FLAG',
      entity: removed.key,
      entityType: 'FLAG',
      details: `Permanently deleted feature flag ${removed.key}.`,
    });

    return { success: true };
  }

  const { data } = await axiosClient.delete(`/flags/${flagId}`);
  return data;
}
