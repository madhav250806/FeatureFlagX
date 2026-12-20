import { useEffect, useState } from 'react';
import {
  KeyRound,
  Plus,
  Trash2,
  Copy,
  Check,
  X,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { getProjects } from '../api/projectApi';
import { createApiKey, getApiKeys, revokeApiKey } from '../api/apiKeyApi';
import { ENVIRONMENTS } from '../config';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import { formatRelativeTime, getErrorMessage } from '../utils/formatters';

export default function ApiKeys() {
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [keys, setKeys] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [error, setError] = useState('');

  // Generate Key modal
  const [createOpen, setCreateOpen] = useState(false);
  const [keyForm, setKeyForm] = useState({ name: '', environment: 'DEV' });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  // One-time secret key reveal
  const [revealedKey, setRevealedKey] = useState(null);
  const [copied, setCopied] = useState(false);

  // Revoke confirmation
  const [keyToRevoke, setKeyToRevoke] = useState(null);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProjects() {
      setLoadingProjects(true);
      try {
        const list = await getProjects();
        if (!active) return;
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId(list[0].id);
        }
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load projects.'));
      } finally {
        if (active) setLoadingProjects(false);
      }
    }
    loadProjects();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    let active = true;
    async function loadKeys() {
      setLoadingKeys(true);
      setError('');
      try {
        const list = await getApiKeys(selectedProjectId);
        if (!active) return;
        setKeys(list);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load API keys.'));
      } finally {
        if (active) setLoadingKeys(false);
      }
    }
    loadKeys();
    return () => {
      active = false;
    };
  }, [selectedProjectId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!keyForm.name.trim()) {
      setFormError('Key name is required.');
      return;
    }

    setCreating(true);
    try {
      const created = await createApiKey(selectedProjectId, keyForm);
      const { plainTextKey, ...maskedRecord } = created;
      setKeys((prev) => [maskedRecord, ...prev]);
      setCreateOpen(false);
      setKeyForm({ name: '', environment: 'DEV' });
      setRevealedKey({ name: maskedRecord.name, value: plainTextKey, environment: maskedRecord.environment });
      setCopied(false);
      toast.success('New API key generated. Copy it now — it will not be shown again.');
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to generate API key.'));
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!revealedKey?.value) return;
    try {
      await navigator.clipboard.writeText(revealedKey.value);
      setCopied(true);
      toast.success('API key copied to clipboard.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Could not copy automatically. Please copy manually.');
    }
  };

  const handleConfirmRevoke = async () => {
    if (!keyToRevoke) return;
    setRevoking(true);
    try {
      await revokeApiKey(keyToRevoke.id);
      setKeys((prev) => prev.filter((k) => k.id !== keyToRevoke.id));
      toast.success(`Revoked "${keyToRevoke.name}".`);
      setKeyToRevoke(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to revoke API key.'));
    } finally {
      setRevoking(false);
    }
  };

  if (loadingProjects) {
    return <Loader message="Loading projects..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">API Keys</h1>
          <p className="page-subheading">
            Manage environment-scoped SDK keys used by your applications to evaluate flags.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!selectedProjectId}
          onClick={() => {
            setFormError('');
            setCreateOpen(true);
          }}
        >
          <Plus size={17} /> Generate Key
        </button>
      </div>

      <div className="toolbar mb-4">
        <div className="flex-center">
          <label htmlFor="key-project-select" className="form-label" style={{ whiteSpace: 'nowrap' }}>
            Project:
          </label>
          <select
            id="key-project-select"
            className="select"
            style={{ minWidth: 240 }}
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* One-time reveal banner */}
      {revealedKey && (
        <div className="card card-padded mb-4" style={{ borderColor: 'var(--warning-border)', background: 'var(--warning-soft)' }}>
          <div className="flex-between mb-3">
            <div className="flex-center" style={{ color: '#92400e' }}>
              <ShieldAlert size={19} />
              <strong>
                Copy your new {revealedKey.environment} API key &ldquo;{revealedKey.name}&rdquo; — shown once
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setRevealedKey(null)}
              aria-label="Dismiss key banner"
            >
              <X size={16} />
            </button>
          </div>
          <div className="secret-key-box">
            <span>{revealedKey.value}</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error mb-4" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        {loadingKeys ? (
          <Loader message="Loading API keys..." />
        ) : keys.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">
              <KeyRound size={22} />
            </span>
            <h3>No API keys for this project</h3>
            <p>Generate an environment-scoped key so your SDK can fetch feature flags securely.</p>
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} /> Generate Key
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Environment</th>
                  <th>Key (Masked)</th>
                  <th>Created By</th>
                  <th>Last Used</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => {
                  const envBadgeVariant =
                    key.environment === 'PROD'
                      ? 'success'
                      : key.environment === 'STAGING'
                      ? 'warning'
                      : 'primary';
                  return (
                    <tr key={key.id}>
                      <td>
                        <strong>{key.name}</strong>
                      </td>
                      <td>
                        <span className={`badge badge-${envBadgeVariant}`}>{key.environment}</span>
                      </td>
                      <td>
                        <span className="key-pill">{key.maskedKey}</span>
                      </td>
                      <td className="text-secondary">{key.createdBy}</td>
                      <td className="text-muted text-sm">{formatRelativeTime(key.lastUsedAt)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setKeyToRevoke(key)}
                        >
                          <Trash2 size={14} /> Revoke
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate API Key Modal */}
      {createOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setCreateOpen(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Generate New API Key</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleGenerate}>
              <div className="modal-body stack-md">
                {formError && (
                  <div className="alert alert-error">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="new-key-name" className="form-label">
                    Key name
                  </label>
                  <input
                    id="new-key-name"
                    type="text"
                    className="input"
                    placeholder="e.g., Backend Service Prod Key"
                    value={keyForm.name}
                    onChange={(e) => setKeyForm((prev) => ({ ...prev, name: e.target.value }))}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="new-key-env" className="form-label">
                    Environment
                  </label>
                  <select
                    id="new-key-env"
                    className="select"
                    value={keyForm.environment}
                    onChange={(e) =>
                      setKeyForm((prev) => ({ ...prev, environment: e.target.value }))
                    }
                  >
                    {ENVIRONMENTS.map((env) => (
                      <option key={env.key} value={env.key}>
                        {env.label} ({env.key})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="alert alert-info">
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>The full key secret will only be displayed once immediately after creation.</span>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating && <Loader inline />}
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Revoke Modal */}
      <ConfirmModal
        open={Boolean(keyToRevoke)}
        title="Revoke API key?"
        message={`Any applications using "${keyToRevoke?.name}" will immediately lose access to flag evaluations.`}
        confirmLabel="Revoke Key"
        loading={revoking}
        onConfirm={handleConfirmRevoke}
        onClose={() => setKeyToRevoke(null)}
      />
    </div>
  );
}
