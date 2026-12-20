import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  Save,
  Plus,
  Trash2,
  Archive,
  RotateCcw,
  AlertCircle,
  History,
} from 'lucide-react';
import {
  deleteFlag,
  getFlagById,
  updateFlag,
  updateFlagEnvironment,
} from '../api/flagApi';
import { getAuditLogs } from '../api/auditApi';
import { RULE_ATTRIBUTES, RULE_OPERATORS } from '../config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EnvironmentTabs from '../components/EnvironmentTabs';
import ToggleSwitch from '../components/ToggleSwitch';
import RolloutSlider from '../components/RolloutSlider';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import {
  formatDateTime,
  formatRelativeTime,
  getActionMeta,
  getErrorMessage,
} from '../utils/formatters';

export default function FlagDetail() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const toast = useToast();

  const initialEnv = ['DEV', 'STAGING', 'PROD'].includes(searchParams.get('env'))
    ? searchParams.get('env')
    : 'DEV';

  const [flag, setFlag] = useState(null);
  const [activeEnv, setActiveEnv] = useState(initialEnv);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable metadata state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Editable environment config state
  const [envDraft, setEnvDraft] = useState({
    enabled: false,
    rolloutPercentage: 0,
    rules: [],
  });
  const [savingEnv, setSavingEnv] = useState(false);

  // Confirm dialogs
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadHistory = useCallback(async (flagKey) => {
    try {
      const data = await getAuditLogs({ entity: flagKey, page: 1, pageSize: 12 });
      setHistory(data.items || []);
    } catch {
      // Non-blocking history panel
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getFlagById(id);
        if (!active) return;
        setFlag(data);
        setName(data.name);
        setDescription(data.description || '');
        const selectedEnv = ['DEV', 'STAGING', 'PROD'].includes(activeEnv) ? activeEnv : 'DEV';
        const cfg = data.environments?.[selectedEnv] || {
          enabled: false,
          rolloutPercentage: 0,
          rules: [],
        };
        setEnvDraft({
          enabled: Boolean(cfg.enabled),
          rolloutPercentage: Number(cfg.rolloutPercentage) || 0,
          rules: Array.isArray(cfg.rules) ? cfg.rules : [],
        });
        await loadHistory(data.key);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load feature flag.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // Only refetch when switching flag id; environment tab changes update local draft directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, loadHistory]);

  const handleEnvChange = (nextEnv) => {
    setActiveEnv(nextEnv);
    setSearchParams({ env: nextEnv }, { replace: true });
    if (flag) {
      const cfg = flag.environments?.[nextEnv] || {
        enabled: false,
        rolloutPercentage: 0,
        rules: [],
      };
      setEnvDraft({
        enabled: Boolean(cfg.enabled),
        rolloutPercentage: Number(cfg.rolloutPercentage) || 0,
        rules: Array.isArray(cfg.rules) ? cfg.rules : [],
      });
    }
  };

  // Save flag name & description
  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Flag name cannot be empty.');
      return;
    }
    setSavingMeta(true);
    try {
      const updated = await updateFlag(flag.id, { name, description });
      setFlag((prev) => ({ ...prev, ...updated }));
      toast.success('Flag details updated.');
      loadHistory(flag.key);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update flag details.'));
    } finally {
      setSavingMeta(false);
    }
  };

  // Optimistic toggle inside FlagDetail with rollback on failure
  const handleToggleEnv = async (nextEnabled) => {
    if (!canEdit || flag.archived) return;
    const previousFlag = flag;
    const previousDraft = envDraft;

    setEnvDraft((prev) => ({ ...prev, enabled: nextEnabled }));
    setFlag((prev) => ({
      ...prev,
      environments: {
        ...prev.environments,
        [activeEnv]: { ...prev.environments[activeEnv], enabled: nextEnabled },
      },
    }));

    try {
      const saved = await updateFlagEnvironment(flag.id, activeEnv, {
        enabled: nextEnabled,
      });
      setFlag((prev) => ({
        ...prev,
        environments: { ...prev.environments, [activeEnv]: saved },
      }));
      toast.success(`Flag turned ${nextEnabled ? 'ON' : 'OFF'} in ${activeEnv}.`);
      loadHistory(flag.key);
    } catch (err) {
      setFlag(previousFlag);
      setEnvDraft(previousDraft);
      toast.error(getErrorMessage(err, 'Failed to toggle flag. Reverted.'));
    }
  };

  // Targeting rule builder helpers
  const addRule = () => {
    setEnvDraft((prev) => ({
      ...prev,
      rules: [
        ...prev.rules,
        {
          id: `rule-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          attribute: 'role',
          operator: 'equals',
          value: '',
        },
      ],
    }));
  };

  const updateRule = (ruleId, field, value) => {
    setEnvDraft((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === ruleId ? { ...r, [field]: value } : r)),
    }));
  };

  const removeRule = (ruleId) => {
    setEnvDraft((prev) => ({
      ...prev,
      rules: prev.rules.filter((r) => r.id !== ruleId),
    }));
  };

  const handleSaveEnvConfig = async () => {
    const hasEmptyRule = envDraft.rules.some((r) => !r.value.trim());
    if (hasEmptyRule) {
      toast.error('Please fill in a value for every targeting rule or remove empty rules.');
      return;
    }

    setSavingEnv(true);
    try {
      const saved = await updateFlagEnvironment(flag.id, activeEnv, {
        enabled: envDraft.enabled,
        rolloutPercentage: envDraft.rolloutPercentage,
        rules: envDraft.rules,
      });
      setFlag((prev) => ({
        ...prev,
        environments: { ...prev.environments, [activeEnv]: saved },
      }));
      toast.success(`Saved ${activeEnv} configuration.`);
      loadHistory(flag.key);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save environment settings.'));
    } finally {
      setSavingEnv(false);
    }
  };

  const handleArchiveToggle = async () => {
    setActionLoading(true);
    try {
      const nextArchived = !flag.archived;
      const updated = await updateFlag(flag.id, { archived: nextArchived });
      setFlag((prev) => ({ ...prev, ...updated }));
      toast.success(nextArchived ? 'Flag archived.' : 'Flag restored from archive.');
      setArchiveModalOpen(false);
      loadHistory(flag.key);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteFlag = async () => {
    setActionLoading(true);
    try {
      await deleteFlag(flag.id);
      toast.success(`Deleted "${flag.name}".`);
      navigate(`/projects/${flag.projectId}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete feature flag.'));
      setActionLoading(false);
    }
  };

  if (loading) {
    return <Loader message="Loading feature flag..." />;
  }

  if (error || !flag) {
    return (
      <div className="card card-padded">
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error || 'Feature flag not found.'}</span>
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
          <Link to={`/projects/${flag.projectId}`}>{flag.projectName || 'Project'}</Link>
          <ChevronRight size={14} />
          <span>{flag.key}</span>
        </div>

        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="flex-center" style={{ flexWrap: 'wrap', gap: 10 }}>
              <h1 className="page-heading">{flag.name}</h1>
              <span className="key-pill">{flag.key}</span>
              {flag.archived && <span className="badge badge-warning">Archived</span>}
            </div>
            <p className="page-subheading">
              Last updated {formatRelativeTime(flag.updatedAt)}
            </p>
          </div>

          {canEdit && (
            <div className="header-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setArchiveModalOpen(true)}
              >
                {flag.archived ? <RotateCcw size={15} /> : <Archive size={15} />}
                {flag.archived ? 'Restore Flag' : 'Archive'}
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => setDeleteModalOpen(true)}
              >
                <Trash2 size={15} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {flag.archived && (
        <div className="alert alert-warning">
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>
            This flag is archived. Environment toggles and edits are paused until it is restored.
          </span>
        </div>
      )}

      <div className="detail-grid">
        <div className="stack-lg">
          {/* Metadata Card */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Flag Details</h3>
                <p className="card-subtitle">Edit the display name and description for this flag</p>
              </div>
            </div>
            <form onSubmit={handleSaveMeta} className="card-padded stack-md">
              <div className="form-group">
                <label htmlFor="detail-name" className="form-label">
                  Name
                </label>
                <input
                  id="detail-name"
                  type="text"
                  className="input"
                  value={name}
                  disabled={!canEdit}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="detail-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="detail-desc"
                  className="textarea"
                  value={description}
                  disabled={!canEdit}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {canEdit && (
                <div>
                  <button type="submit" className="btn btn-primary" disabled={savingMeta}>
                    {savingMeta ? <Loader inline /> : <Save size={15} />}
                    Save Details
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Per-Environment Configuration Card */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Environment Configuration</h3>
                <p className="card-subtitle">
                  Control toggle state, gradual rollout percentage, and targeting rules per environment
                </p>
              </div>
            </div>

            <div className="card-padded stack-lg">
              <div className="flex-between">
                <EnvironmentTabs activeEnv={activeEnv} onChange={handleEnvChange} />
                <ToggleSwitch
                  checked={envDraft.enabled}
                  disabled={!canEdit || flag.archived}
                  onChange={handleToggleEnv}
                  ariaLabel={`Enable ${flag.name} in ${activeEnv}`}
                />
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                <RolloutSlider
                  value={envDraft.rolloutPercentage}
                  disabled={!canEdit || flag.archived}
                  onChange={(pct) =>
                    setEnvDraft((prev) => ({ ...prev, rolloutPercentage: pct }))
                  }
                />
              </div>

              {/* Targeting Rules Builder */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                <div className="flex-between mb-3">
                  <div>
                    <h4 style={{ margin: 0, fontSize: 14.5 }}>Targeting Rules</h4>
                    <p className="card-subtitle">
                      Match users by attributes before applying percentage rollout.
                    </p>
                  </div>
                  {canEdit && !flag.archived && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addRule}>
                      <Plus size={14} /> Add Rule
                    </button>
                  )}
                </div>

                {envDraft.rules.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 16px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--border-strong)',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: 13,
                    }}
                  >
                    No targeting rules configured for {activeEnv}. Rollout applies to all users.
                  </div>
                ) : (
                  <div className="stack-md">
                    {envDraft.rules.map((rule) => (
                      <div key={rule.id} className="rule-row">
                        <select
                          className="select"
                          value={rule.attribute}
                          disabled={!canEdit || flag.archived}
                          onChange={(e) => updateRule(rule.id, 'attribute', e.target.value)}
                          aria-label="Rule attribute"
                        >
                          {RULE_ATTRIBUTES.map((attr) => (
                            <option key={attr} value={attr}>
                              {attr}
                            </option>
                          ))}
                        </select>

                        <select
                          className="select"
                          value={rule.operator}
                          disabled={!canEdit || flag.archived}
                          onChange={(e) => updateRule(rule.id, 'operator', e.target.value)}
                          aria-label="Rule operator"
                        >
                          {RULE_OPERATORS.map((op) => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          className="input"
                          placeholder="e.g., pro, enterprise"
                          value={rule.value}
                          disabled={!canEdit || flag.archived}
                          onChange={(e) => updateRule(rule.id, 'value', e.target.value)}
                          aria-label="Rule value"
                        />

                        {canEdit && !flag.archived && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => removeRule(rule.id)}
                            title="Remove rule"
                            aria-label="Remove targeting rule"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canEdit && !flag.archived && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSaveEnvConfig}
                    disabled={savingEnv}
                  >
                    {savingEnv ? <Loader inline /> : <Save size={15} />}
                    Save {activeEnv} Configuration
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* History Panel */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title flex-center">
                <History size={17} /> Change History
              </h3>
              <p className="card-subtitle">Audit trail for {flag.key}</p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="empty-state">
              <p>No audit history recorded for this flag yet.</p>
            </div>
          ) : (
            <ul className="activity-list">
              {history.map((entry) => {
                const meta = getActionMeta(entry.action);
                return (
                  <li key={entry.id} className="activity-item">
                    <span className="activity-dot" />
                    <div className="activity-body">
                      <div className="activity-title">
                        <strong>{entry.user}</strong>
                        <span className={`badge badge-${meta.variant}`}>{meta.label}</span>
                        {entry.environment && (
                          <span className="badge badge-neutral">{entry.environment}</span>
                        )}
                      </div>
                      <div className="activity-detail">{entry.details}</div>
                      <div className="activity-time" title={formatDateTime(entry.timestamp)}>
                        {formatRelativeTime(entry.timestamp)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Confirm Archive / Restore */}
      <ConfirmModal
        open={archiveModalOpen}
        title={flag.archived ? 'Restore feature flag?' : 'Archive feature flag?'}
        message={
          flag.archived
            ? `Restoring "${flag.name}" will re-enable editing and environment toggles.`
            : `Archiving "${flag.name}" pauses toggles and marks it as inactive across all environments.`
        }
        confirmLabel={flag.archived ? 'Restore Flag' : 'Archive Flag'}
        variant={flag.archived ? 'primary' : 'danger'}
        loading={actionLoading}
        onConfirm={handleArchiveToggle}
        onClose={() => setArchiveModalOpen(false)}
      />

      {/* Confirm Delete */}
      <ConfirmModal
        open={deleteModalOpen}
        title="Delete feature flag permanently?"
        message={`This will permanently remove "${flag.name}" (${flag.key}) and its configuration across all environments. This action cannot be undone.`}
        confirmLabel="Delete Flag"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleDeleteFlag}
        onClose={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
