import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  FolderKanban,
  Flag,
  ToggleRight,
  Activity,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { getAnalyticsSummary } from '../api/analyticsApi';
import { getAuditLogs } from '../api/auditApi';
import StatCard from '../components/StatCard';
import Loader from '../components/Loader';
import {
  formatNumber,
  formatRelativeTime,
  getActionMeta,
  getErrorMessage,
} from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [summaryData, auditData] = await Promise.all([
          getAnalyticsSummary(),
          getAuditLogs({ page: 1, pageSize: 6 }),
        ]);
        if (!active) return;
        setSummary(summaryData);
        setRecentLogs(auditData.items || []);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Loader message="Loading dashboard overview..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">Welcome back, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className="page-subheading">
            Monitor feature flag rollouts, daily evaluations, and recent team changes.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/projects" className="btn btn-primary">
            View Projects <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error mb-4" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Projects"
              value={formatNumber(summary.totalProjects)}
              hint="Active applications managed"
              icon={FolderKanban}
              tone="blue"
            />
            <StatCard
              label="Total Flags"
              value={formatNumber(summary.totalFlags)}
              hint={`${summary.archivedFlags || 0} archived`}
              icon={Flag}
              tone="sky"
            />
            <StatCard
              label="Enabled Flags"
              value={formatNumber(summary.enabledFlags)}
              hint="Currently ON in Production"
              icon={ToggleRight}
              tone="green"
            />
            <StatCard
              label="Evaluations Today"
              value={formatNumber(summary.evaluationsToday)}
              hint="Across all environments"
              icon={Activity}
              tone="amber"
            />
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Evaluations (Last 7 Days)</h3>
                  <p className="card-subtitle">Daily flag evaluation volume across SDK clients</p>
                </div>
                <Link to="/analytics" className="btn btn-ghost btn-sm">
                  Analytics <ArrowRight size={14} />
                </Link>
              </div>
              <div className="card-padded">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={summary.evaluationsTrend}
                      margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                      />
                      <Tooltip
                        formatter={(val) => [formatNumber(val), 'Evaluations']}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="evaluations"
                        stroke="#2563eb"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Recent Audit Activity</h3>
                  <p className="card-subtitle">Latest changes made by your team</p>
                </div>
                <Link to="/audit-logs" className="btn btn-ghost btn-sm">
                  View all <ArrowRight size={14} />
                </Link>
              </div>
              {recentLogs.length === 0 ? (
                <div className="empty-state">
                  <p>No recent activity recorded yet.</p>
                </div>
              ) : (
                <ul className="activity-list">
                  {recentLogs.map((log) => {
                    const meta = getActionMeta(log.action);
                    return (
                      <li key={log.id} className="activity-item">
                        <span className="activity-dot" />
                        <div className="activity-body">
                          <div className="activity-title">
                            <strong>{log.user}</strong>
                            <span className={`badge badge-${meta.variant}`}>{meta.label}</span>
                            <span className="key-pill">{log.entity}</span>
                          </div>
                          <div className="activity-detail">{log.details}</div>
                          <div className="activity-time">
                            {formatRelativeTime(log.timestamp)}
                            {log.environment ? ` • ${log.environment}` : ''}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
