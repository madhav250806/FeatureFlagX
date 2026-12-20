import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { clone, delay, mockFlags, mockProjects, recordMockAudit } from '../mock/mockData';

/**
 * Fetches all projects with flag counts.
 */
export async function getProjects() {
  if (USE_MOCK) {
    await delay();
    const enriched = mockProjects.map((project) => {
      const flags = mockFlags.filter((f) => f.projectId === project.id);
      const enabledCount = flags.filter((f) => !f.archived && f.environments.PROD.enabled).length;
      return {
        ...project,
        flagCount: flags.length,
        enabledFlagCount: enabledCount,
      };
    });
    return clone(enriched);
  }

  const { data } = await axiosClient.get('/projects');
  return data;
}

/**
 * Fetches a single project by id.
 */
export async function getProjectById(id) {
  if (USE_MOCK) {
    await delay();
    const project = mockProjects.find((p) => p.id === id);
    if (!project) {
      const error = new Error('Project not found.');
      error.status = 404;
      throw error;
    }
    const flags = mockFlags.filter((f) => f.projectId === id);
    return clone({
      ...project,
      flagCount: flags.length,
      enabledFlagCount: flags.filter((f) => !f.archived && f.environments.PROD.enabled).length,
    });
  }

  const { data } = await axiosClient.get(`/projects/${id}`);
  return data;
}

/**
 * Creates a new project.
 */
export async function createProject(payload) {
  if (USE_MOCK) {
    await delay();
    const normalizedKey = (payload.key || payload.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (mockProjects.some((p) => p.key === normalizedKey)) {
      throw new Error(`Project key "${normalizedKey}" already exists.`);
    }

    let creator = { id: 'usr-1', name: 'Aarav Mehta', email: 'admin@featureflagx.io' };
    try {
      const stored = localStorage.getItem('ffx_user');
      if (stored) creator = JSON.parse(stored);
    } catch {
      // Ignore parse errors
    }

    const now = new Date().toISOString();
    const newProject = {
      id: `proj-${Date.now()}`,
      name: payload.name.trim(),
      key: normalizedKey,
      description: (payload.description || '').trim(),
      createdAt: now,
      updatedAt: now,
      members: [
        {
          id: `mem-${Date.now()}`,
          userId: creator.id,
          name: creator.name,
          email: creator.email,
          role: 'ADMIN',
          addedAt: now,
        },
      ],
    };

    mockProjects.unshift(newProject);
    recordMockAudit({
      action: 'CREATED_PROJECT',
      entity: newProject.key,
      entityType: 'PROJECT',
      details: `Created project ${newProject.name}.`,
    });

    return clone({ ...newProject, flagCount: 0, enabledFlagCount: 0 });
  }

  const { data } = await axiosClient.post('/projects', payload);
  return data;
}

/**
 * Adds a team member to a project (ADMIN only).
 */
export async function addProjectMember(projectId, member) {
  if (USE_MOCK) {
    await delay();
    const project = mockProjects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');

    const email = member.email.trim().toLowerCase();
    if (project.members.some((m) => m.email.toLowerCase() === email)) {
      throw new Error('This user is already a member of the project.');
    }

    const newMember = {
      id: `mem-${Date.now()}`,
      userId: `usr-${Date.now()}`,
      name: member.name?.trim() || email.split('@')[0],
      email,
      role: member.role || 'VIEWER',
      addedAt: new Date().toISOString(),
    };
    project.members.push(newMember);
    project.updatedAt = new Date().toISOString();

    recordMockAudit({
      action: 'ADDED_MEMBER',
      entity: email,
      entityType: 'TEAM',
      details: `Added ${newMember.name} to ${project.name} as ${newMember.role}.`,
    });

    return clone(newMember);
  }

  const { data } = await axiosClient.post(`/projects/${projectId}/members`, member);
  return data;
}

/**
 * Updates a team member's role inside a project (ADMIN only).
 */
export async function updateProjectMemberRole(projectId, memberId, role) {
  if (USE_MOCK) {
    await delay(200);
    const project = mockProjects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');
    const member = project.members.find((m) => m.id === memberId);
    if (!member) throw new Error('Member not found.');

    const previousRole = member.role;
    member.role = role;
    project.updatedAt = new Date().toISOString();

    recordMockAudit({
      action: 'UPDATED_MEMBER_ROLE',
      entity: member.email,
      entityType: 'TEAM',
      details: `Changed ${member.name}'s role from ${previousRole} to ${role}.`,
    });

    return clone(member);
  }

  const { data } = await axiosClient.put(`/projects/${projectId}/members/${memberId}`, { role });
  return data;
}

/**
 * Removes a team member from a project (ADMIN only).
 */
export async function removeProjectMember(projectId, memberId) {
  if (USE_MOCK) {
    await delay(200);
    const project = mockProjects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');
    const idx = project.members.findIndex((m) => m.id === memberId);
    if (idx === -1) throw new Error('Member not found.');

    const [removed] = project.members.splice(idx, 1);
    project.updatedAt = new Date().toISOString();

    recordMockAudit({
      action: 'REMOVED_MEMBER',
      entity: removed.email,
      entityType: 'TEAM',
      details: `Removed ${removed.name} from ${project.name}.`,
    });

    return { success: true };
  }

  const { data } = await axiosClient.delete(`/projects/${projectId}/members/${memberId}`);
  return data;
}
