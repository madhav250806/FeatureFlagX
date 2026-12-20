import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  FolderKanban,
  ArrowRight,
  Flag,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { createProject, getProjects } from '../api/projectApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';
import { formatRelativeTime, getErrorMessage } from '../utils/formatters';

export default function Projects() {
  const { canEdit } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Project Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [keyTouched, setKeyTouched] = useState(false);
  const [formError, setFormError] = useState('');

  const loadProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      key: keyTouched
        ? prev.key
        : value
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
    }));
  };

  const resetModal = () => {
    setForm({ name: '', key: '', description: '' });
    setKeyTouched(false);
    setFormError('');
    setModalOpen(false);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Project name is required.');
      return;
    }

    setCreating(true);
    try {
      const created = await createProject(form);
      setProjects((prev) => [created, ...prev]);
      toast.success(`Project "${created.name}" created.`);
      resetModal();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create project.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">Projects</h1>
          <p className="page-subheading">
            Organize feature flags, environments, and team permissions by application.
          </p>
        </div>
        {canEdit && (
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={17} />
            Create Project
          </button>
        )}
      </div>

      <div className="toolbar mb-4">
        <div className="search-box">
          <Search size={16} className="search-box-icon" />
          <input
            type="text"
            className="input"
            placeholder="Search projects by name or key..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="text-sm text-muted">
          Showing {filteredProjects.length} of {projects.length} project
          {projects.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div className="alert alert-error mb-4" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Loader message="Loading projects..." />
      ) : filteredProjects.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon">
              <FolderKanban size={22} />
            </span>
            <h3>{search ? 'No matching projects' : 'No projects yet'}</h3>
            <p>
              {search
                ? `No projects match "${search}". Try adjusting your search.`
                : 'Create your first project to start managing feature flags.'}
            </p>
            {canEdit && !search && (
              <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                <Plus size={16} /> Create Project
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <Link key={project.id} to={`/projects/${project.id}`} className="project-card">
              <div className="project-card-header">
                <div className="flex-center" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <span className="project-icon">
                    <FolderKanban size={20} />
                  </span>
                  <div>
                    <h3 className="project-card-title">{project.name}</h3>
                    <span className="key-pill">{project.key}</span>
                  </div>
                </div>
                <ArrowRight size={17} color="#94a3b8" />
              </div>

              <p className="project-card-desc">
                {project.description || 'No description provided for this project.'}
              </p>

              <div className="project-card-stats">
                <span className="flex-center" style={{ gap: 5 }}>
                  <Flag size={14} />
                  <strong>{project.flagCount ?? 0}</strong> flags
                </span>
                <span className="flex-center" style={{ gap: 5 }}>
                  <Users size={14} />
                  <strong>{project.members?.length ?? 0}</strong> members
                </span>
                <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
                  {formatRelativeTime(project.updatedAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={resetModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Project</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={resetModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="modal-body stack-md">
                {formError && (
                  <div className="alert alert-error">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="proj-name" className="form-label">
                    Project name
                  </label>
                  <input
                    id="proj-name"
                    type="text"
                    className="input"
                    placeholder="e.g., Billing Portal"
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="proj-key" className="form-label">
                    Project key
                  </label>
                  <input
                    id="proj-key"
                    type="text"
                    className="input mono"
                    placeholder="billing-portal"
                    value={form.key}
                    onChange={(e) => {
                      setKeyTouched(true);
                      setForm((prev) => ({ ...prev, key: e.target.value }));
                    }}
                  />
                  <span className="form-hint">Used by SDKs and API routes to identify this project.</span>
                </div>

                <div className="form-group">
                  <label htmlFor="proj-desc" className="form-label">
                    Description
                  </label>
                  <textarea
                    id="proj-desc"
                    className="textarea"
                    placeholder="Brief description of the application or service..."
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={resetModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating && <Loader inline />}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
