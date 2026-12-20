import { useEffect, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ScrollText,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { getAuditLogs } from '../api/auditApi';
import Loader from '../components/Loader';
import { formatDateTime, getActionMeta, getErrorMessage } from '../utils/formatters';

const ACTION_FILTERS = [
  'ALL',
  'TOGGLED_ON',
  'TOGGLED_OFF',
  'UPDATED_ROLLOUT',
  'UPDATED_RULES',
  'CREATED_FLAG',
  'UPDATED_FLAG',
  'ARCHIVED_FLAG',
  'DELETED_FLAG',
  'CREATED_PROJECT',
  'ADDED_MEMBER',
  'CREATED_KEY',
  'REVOKED_KEY',
];

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    user: '',
    action: 'ALL',
    entity: '',
    dateFrom: '',
    dateTo: '',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await getAuditLogs({
          ...filters,
          page,
          pageSize: 8,
        });
        if (!active) return;
        setLogs(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load audit logs.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [filters, page]);

  const updateFilter = (field, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({
      user: '',
      action: 'ALL',
      entity: '',
      dateFrom: '',
      dateTo: '',
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">Audit Logs</h1>
          <p className="page-subheading">
            Complete history of flag updates, rollouts, team changes, and API key events.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={resetFilters}>
          <RotateCcw size={15} /> Reset Filters
        </button>
      </div>

      {/* Filters Card */}
      <div className="card card-padded mb-4">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          <div className="form-group">
            <label htmlFor="audit-user" className="form-label">
              User
            </label>
            <div className="search-box" style={{ maxWidth: 'none', minWidth: 0 }}>
              <Search size={15} className="search-box-icon" />
              <input
                id="audit-user"
                type="text"
                className="input"
                placeholder="Filter by user..."
                value={filters.user}
                onChange={(e) => updateFilter('user', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="audit-action" className="form-label">
              Action
            </label>
            <select
              id="audit-action"
              className="select"
              value={filters.action}
              onChange={(e) => updateFilter('action', e.target.value)}
            >
              {ACTION_FILTERS.map((act) => (
                <option key={act} value={act}>
                  {act === 'ALL' ? 'All Actions' : getActionMeta(act).label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="audit-entity" className="form-label">
              Entity
            </label>
            <input
              id="audit-entity"
              type="text"
              className="input"
              placeholder="Flag key, project, or details..."
              value={filters.entity}
              onChange={(e) => updateFilter('entity', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="audit-from" className="form-label">
              From date
            </label>
            <input
              id="audit-from"
              type="date"
              className="input"
              value={filters.dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="audit-to" className="form-label">
              To date
            </label>
            <input
              id="audit-to"
              type="date"
              className="input"
              value={filters.dateTo}
              onChange={(e) => updateFilter('dateTo', e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error mb-4" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        {loading ? (
          <Loader message="Loading audit logs..." />
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">
              <ScrollText size={22} />
            </span>
            <h3>No audit entries match your filters</h3>
            <p>Try widening the date range or clearing search filters.</p>
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Environment</th>
                    <th>Details</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const meta = getActionMeta(log.action);
                    return (
                      <tr key={log.id}>
                        <td>
                          <strong>{log.user}</strong>
                        </td>
                        <td>
                          <span className={`badge badge-${meta.variant}`}>{meta.label}</span>
                        </td>
                        <td>
                          <span className="key-pill">{log.entity}</span>
                        </td>
                        <td>
                          {log.environment ? (
                            <span className="badge badge-neutral">{log.environment}</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-secondary" style={{ maxWidth: 320 }}>
                          {log.details}
                        </td>
                        <td className="text-muted text-sm" style={{ whiteSpace: 'nowrap' }}>
                          {formatDateTime(log.timestamp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="pagination-info">
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total}{' '}
                total event{total === 1 ? '' : 's'})
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
