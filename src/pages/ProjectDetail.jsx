import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Plus,
  Search,
  ChevronRight,
  Flag,
  Trash2,
  UserPlus,
  Users,
  X,
  AlertCircle,
  Settings2,
} from 'lucide-react';
import {
  addProjectMember,
  getProjectById,
  removeProjectMember,
  updateProjectMemberRole,
} from '../api/projectApi';
import { createFlag, getProjectFlags, updateFlagEnvironment } from '../api/flagApi';
import { ROLES } from '../config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EnvironmentTabs from '../components/EnvironmentTabs';
import ToggleSwitch from '../components/ToggleSwitch';
import FlagCard from '../components/FlagCard';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import { formatRelativeTime, getErrorMessage, getInitials } from '../utils/formatters';

const FILTER_OPTIONS = ['ALL', 'ENABLED', 'DISABLED', 'ARCHIVED'];

export default function ProjectDetail() {
  const { id } = useParams();
  const { canEdit, isAdmin, user } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [flags, setFlags] = useState([]);
  const [activeEnv, setActiveEnv] = useState('DEV');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [flagsLoading, setFlagsLoading] = useState(false);
  const [error, setError] = useState('');

  // Create Flag modal
  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flagForm, setFlagForm] = useState({ name: '', key: '', description: '' });
  const [flagKeyTouched, setFlagKeyTouched] = useState(false);
  const [flagFormError, setFlagFormError] = useState('');
  const [creatingFlag, setCreatingFlag] = useState(false);

  // Team member management
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({ name: '', email: '', role: 'DEVELOPER' });
  const [memberError, setMemberError] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [removingMember, setRemovingMember] = useState(false);

  const loadFlags = useCallback(async (env) => {
    setFlagsLoading(true);
    try {
      const data = await getProjectFlags(id, env);
      setFlags(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load feature flags.'));
    } finally {
      setFlagsLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError('');
      try {
        const [projData, flagData] = await Promise.all([
          getProjectById(id),
          getProjectFlags(id, activeEnv),
        ]);
        if (!active) return;
        setProject(projData);
        setFlags(flagData);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load project details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
    // Intentionally load project once per id change; env switches trigger loadFlags below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleEnvChange = (nextEnv) => {
    setActiveEnv(nextEnv);
    loadFlags(nextEnv);
  };

  // Optimistic toggle with rollback on failure.
  const handleToggleFlag = async (flag, nextEnabled) => {
    if (!canEdit || flag.archived) return;

    const prevFlags = flags;
    const optimistic = flags.map((item) => {
      if (item.id !== flag.id) return item;
      const updatedEnv = {
        ...(item.envConfig || item.environments?.[activeEnv] || {}),
        enabled: nextEnabled,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...item,
        envConfig: updatedEnv,
        environments: {
          ...item.environments,
          [activeEnv]: updatedEnv,
        },
      };
    });
    setFlags(optimistic);

    try {
      const savedEnv = await updateFlagEnvironment(flag.id, activeEnv, {
        enabled: nextEnabled,
      });
      setFlags((current) =>
        current.map((item) =>
          item.id === flag.id
            ? {
                ...item,
                envConfig: savedEnv,
                environments: { ...item.environments, [activeEnv]: savedEnv },
              }
            : item
        )
      );
      toast.success(
        `${flag.name} turned ${nextEnabled ? 'ON' : 'OFF'} in ${activeEnv}.`
      );
    } catch (err) {
      // Roll back optimistic state if the server request fails.
      setFlags(prevFlags);
      toast.error(getErrorMessage(err, `Failed to toggle ${flag.name}. Changes reverted.`));
    }
  };

  const filteredFlags = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flags.filter((flag) => {
      const envConfig = flag.envConfig || flag.environments?.[activeEnv] || {};
      const matchesSearch =
        !q ||
        flag.name.toLowerCase().includes(q) ||
        flag.key.toLowerCase().includes(q) ||
        (flag.description || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (statusFilter === 'ARCHIVED') return flag.archived;
      if (statusFilter === 'ENABLED') return !flag.archived && Boolean(envConfig.enabled);
      if (statusFilter === 'DISABLED') return !flag.archived && !envConfig.enabled;
      return true;
    });
  }, [flags, search, statusFilter, activeEnv]);

  const handleFlagNameChange = (value) => {
    setFlagForm((prev) => ({
      ...prev,
      name: value,
      key: flagKeyTouched
        ? prev.key
        : value
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_|_$/g, ''),
    }));
  };

  const closeFlagModal = () => {
    setFlagForm({ name: '', key: '', description: '' });
    setFlagKeyTouched(false);
    setFlagFormError('');
    setFlagModalOpen(false);
  };

  const handleCreateFlag = async (e) => {
    e.preventDefault();
    setFlagFormError('');
    if (!flagForm.name.trim()) {
      setFlagFormError('Flag name is required.');
      return;
    }
    if (!flagForm.key.trim()) {
      setFlagFormError('Flag key is required.');
      return;
    }

    setCreatingFlag(true);
    try {
      const created = await createFlag(id, flagForm);
      setFlags((prev) => [
        {
          ...created,
          currentEnv: activeEnv,
          envConfig: created.environments[activeEnv],
        },
        ...prev,
      ]);
      toast.success(`Feature flag "${created.name}" created.`);
      closeFlagModal();
    } catch (err) {
      setFlagFormError(getErrorMessage(err, 'Failed to create feature flag.'));
    } finally {
      setCreatingFlag(false);
    }
  };

  const closeMemberModal = () => {
    setMemberForm({ name: '', email: '', role: 'DEVELOPER' });
    setMemberError('');
    setMemberModalOpen(false);
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    if (!memberForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberForm.email.trim())) {
      setMemberError('Enter a valid email address.');
      return;
    }
    setAddingMember(true);
    try {
      const added = await addProjectMember(id, memberForm);
      setProject((prev) => ({ ...prev, members: [...(prev.members || []), added] }));
      toast.success(`${added.name} added to the project.`);
      closeMemberModal();
    } catch (err) {
      setMemberError(getErrorMessage(err, 'Could not add team member.'));
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      const updated = await updateProjectMemberRole(id, memberId, nextRole);
      setProject((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? updated : m)),
      }));
      toast.success(`Updated role for ${updated.name} to ${nextRole}.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update member role.'));
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    setRemovingMember(true);
    try {
      await removeProjectMember(id, memberToRemove.id);
      setProject((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberToRemove.id),
      }));
      toast.success(`Removed ${memberToRemove.name} from the project.`);
      setMemberToRemove(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove team member.'));
    } finally {
      setRemovingMember(false);
    }
  };

  if (loading) {
    return <Loader message="Loading project details..." />;
  }

  if (error || !project) {
    return (
      <div className="card card-padded">
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error || 'Project not found.'}</span>
        </div>
        <Link to="/projects" className="btn btn-secondary mt-4">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="breadcrumb">
          <Link to="/projects">Projects</Link>
          <ChevronRight size={14} />
          <span>{project.name}</span>
        </div>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="flex-center" style={{ flexWrap: 'wrap', gap: 10 }}>
              <h1 className="page-heading">{project.name}</h1>
              <span className="key-pill">{project.key}</span>
            </div>
            <p className="page-subheading">
              {project.description || 'Manage feature flags and environment rollouts.'}
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setFlagModalOpen(true)}
            >
              <Plus size={17} />
              Create Flag
            </button>
          )}
        </div>
      </div>

      <div className="flex-between">
        <EnvironmentTabs activeEnv={activeEnv} onChange={handleEnvChange} />
        {!canEdit && (
          <span className="badge badge-neutral">Read-only view ({user?.role})</span>
        )}
      </div>

      {/* Feature Flags Section */}
      <div className="card">
        <div className="card-header">
          <div className="toolbar" style={{ width: '100%' }}>
            <div className="search-box">
              <Search size={16} className="search-box-icon" />
              <input
                type="text"
                className="input"
                placeholder="Search flags by name or key..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-pills" role="group" aria-label="Filter flags">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatusFilter(option)}
                  className={`filter-pill${statusFilter === option ? ' active' : ''}`}
                >
                  {option.charAt(0) + option.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {flagsLoading ? (
          <Loader message={`Loading flags for ${activeEnv}...`} />
        ) : filteredFlags.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">
              <Flag size={22} />
            </span>
            <h3>No feature flags found</h3>
            <p>
              {search || statusFilter !== 'ALL'
                ? 'Try clearing your search or status filter.'
                : 'Create your first feature flag for this project.'}
            </p>
            {canEdit && !search && statusFilter === 'ALL' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setFlagModalOpen(true)}
              >
                <Plus size={16} /> Create Flag
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="table-wrapper flags-table-desktop">
              <table className="table">
                <thead>
                  <tr>
                    <th>Flag Name</th>
                    <th>Key</th>
                    <th>Status ({activeEnv})</th>
                    <th>Rollout</th>
                    <th>Last Updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFlags.map((flag) => {
                    const envConfig = flag.envConfig || flag.environments?.[activeEnv] || {};
                    return (
                      <tr key={flag.id}>
                        <td>
                          <Link
                            to={`/flags/${flag.id}?env=${activeEnv}`}
                            className="flag-name-link"
                          >
                            <span>{flag.name}</span>
                            {flag.archived && (
                              <span className="badge badge-warning">Archived</span>
                            )}
                          </Link>
                        </td>
                        <td>
                          <span className="key-pill">{flag.key}</span>
                        </td>
                        <td>
                          <ToggleSwitch
                            checked={Boolean(envConfig.enabled)}
                            disabled={!canEdit || flag.archived}
                            onChange={(val) => handleToggleFlag(flag, val)}
                            ariaLabel={`Toggle ${flag.name} in ${activeEnv}`}
                          />
                        </td>
                        <td>
                          <div className="progress-inline">
                            <div className="progress-track">
                              <div
                                className={`progress-fill${envConfig.enabled ? '' : ' off'}`}
                                style={{ width: `${envConfig.rolloutPercentage || 0}%` }}
                              />
                            </div>
                            <span className="progress-pct">
                              {envConfig.rolloutPercentage || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="text-muted text-sm">
                          {formatRelativeTime(envConfig.updatedAt || flag.updatedAt)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Link
                            to={`/flags/${flag.id}?env=${activeEnv}`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Settings2 size={14} />
                            {canEdit ? 'Configure' : 'View'}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="flag-cards-mobile">
              {filteredFlags.map((flag) => (
                <FlagCard
                  key={flag.id}
                  flag={flag}
                  env={activeEnv}
                  readOnly={!canEdit}
                  onToggle={handleToggleFlag}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Team Members Section */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title flex-center">
              <Users size={18} /> Team Members
            </h3>
            <p className="card-subtitle">
              {isAdmin
                ? 'Assign roles to control who can edit flags or manage project access.'
                : 'View members with access to this project. Only admins can modify team access.'}
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMemberModalOpen(true)}
            >
              <UserPlus size={15} /> Add Member
            </button>
          )}
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Added</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(project.members || []).map((member) => (
                <tr key={member.id}>
                  <td>
                    <div className="flex-center">
                      <span className="user-avatar">{getInitials(member.name)}</span>
                      <strong>{member.name}</strong>
                    </div>
                  </td>
                  <td className="text-secondary">{member.email}</td>
                  <td>
                    {isAdmin ? (
                      <select
                        className="select"
                        style={{ maxWidth: 150, padding: '6px 10px' }}
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value)}
                        aria-label={`Role for ${member.name}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="badge badge-neutral">{member.role}</span>
                    )}
                  </td>
                  <td className="text-muted text-sm">{formatRelativeTime(member.addedAt)}</td>
                  {isAdmin && (
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setMemberToRemove(member)}
                        disabled={project.members.length <= 1}
                        title="Remove member"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Flag Modal */}
      {flagModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={closeFlagModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Feature Flag</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={closeFlagModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateFlag}>
              <div className="modal-body stack-md">
                {flagFormError && (
                  <div className="alert alert-error">
                    <AlertCircle size={16} />
                    <span>{flagFormError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="flag-name" className="form-label">
                    Flag name
                  </label>
                  <input
                    id="flag-name"
                    type="text"
                    className="input"
                    placeholder="e.g., Holiday Banner"
                    value={flagForm.name}
                    onChange={(e) => handleFlagNameChange(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="flag-key" className="form-label">
                    Flag key
                  </label>
                  <input
                    id="flag-key"
                    type="text"
                    className="input mono"
                    placeholder="holiday_banner"
                    value={flagForm.key}
                    onChange={(e) => {
                      setFlagKeyTouched(true);
                      setFlagForm((prev) => ({ ...prev, key: e.target.value }));
                    }}
                  />
                  <span className="form-hint">Snake-case key referenced by application SDKs.</span>
                </div>

                <div className="form-group">
                  <label htmlFor="flag-desc" className="form-label">
                    Description
                  </label>
                  <textarea
                    id="flag-desc"
                    className="textarea"
                    placeholder="What behavior does this flag control?"
                    value={flagForm.description}
                    onChange={(e) =>
                      setFlagForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeFlagModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creatingFlag}>
                  {creatingFlag && <Loader inline />}
                  Create Flag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Team Member Modal */}
      {memberModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={closeMemberModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Team Member</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={closeMemberModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddMember}>
              <div className="modal-body stack-md">
                {memberError && (
                  <div className="alert alert-error">
                    <AlertCircle size={16} />
                    <span>{memberError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="mem-name" className="form-label">
                    Full name
                  </label>
                  <input
                    id="mem-name"
                    type="text"
                    className="input"
                    placeholder="Taylor Morgan"
                    value={memberForm.name}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="mem-email" className="form-label">
                    Email address
                  </label>
                  <input
                    id="mem-email"
                    type="email"
                    className="input"
                    placeholder="taylor@company.com"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="mem-role" className="form-label">
                    Role
                  </label>
                  <select
                    id="mem-role"
                    className="select"
                    value={memberForm.role}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, role: e.target.value }))}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeMemberModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={addingMember}>
                  {addingMember && <Loader inline />}
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Remove Member */}
      <ConfirmModal
        open={Boolean(memberToRemove)}
        title="Remove team member?"
        message={`Are you sure you want to remove ${memberToRemove?.name} (${memberToRemove?.email}) from ${project.name}?`}
        confirmLabel="Remove Member"
        loading={removingMember}
        onConfirm={handleConfirmRemoveMember}
        onClose={() => setMemberToRemove(null)}
      />
    </div>
  );
}
