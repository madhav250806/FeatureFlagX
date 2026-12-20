import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { AlertCircle } from 'lucide-react';
import { getAnalyticsSummary } from '../api/analyticsApi';
import Loader from '../components/Loader';
import { formatNumber, getErrorMessage } from '../utils/formatters';

export default function Analytics() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getAnalyticsSummary();
        if (!active) return;
        setSummary(data);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load analytics data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Loader message="Loading analytics..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">Analytics</h1>
          <p className="page-subheading">
            Compare flag evaluation volume, status distribution, and rollout progress by environment.
          </p>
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
          <div className="analytics-grid">
            {/* Bar chart: evaluations per flag */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Evaluations per Flag</h3>
                  <p className="card-subtitle">Total evaluation volume across all SDK clients</p>
                </div>
              </div>
              <div className="card-padded">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.evaluationsByFlag}
                      margin={{ top: 10, right: 12, left: 0, bottom: 28 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="key"
                        angle={-25}
                        textAnchor="end"
                        interval={0}
                        height={58}
                        tick={{ fontSize: 11.5, fill: '#64748b' }}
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
                      <Bar dataKey="evaluations" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Pie chart: enabled vs disabled */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Flag Status (Production)</h3>
                  <p className="card-subtitle">Enabled vs. disabled feature flags</p>
                </div>
              </div>
              <div className="card-padded">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.flagStatusDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={3}
                      >
                        {summary.flagStatusDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val} flag${val === 1 ? '' : 's'}`, name]}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #e2e8f0',
                        }}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Rollout Progress Matrix */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Rollout Progress Across Environments</h3>
                <p className="card-subtitle">
                  Active flags comparing rollout percentages in Development, Staging, and Production
                </p>
              </div>
            </div>

            <div className="rollout-matrix-row rollout-matrix-header">
              <span>Feature Flag</span>
              <span>Development</span>
              <span>Staging</span>
              <span>Production</span>
            </div>

            {summary.rolloutProgress.map((row) => (
              <div key={row.id} className="rollout-matrix-row">
                <div>
                  <Link to={`/flags/${row.id}`} className="flag-name-link">
                    {row.name}
                  </Link>
                  <div className="mt-1">
                    <span className="key-pill">{row.key}</span>
                  </div>
                </div>

                {['DEV', 'STAGING', 'PROD'].map((envKey) => {
                  const cfg = row[envKey];
                  return (
                    <div key={envKey} className="progress-inline">
                      <span
                        className={`badge ${cfg.enabled ? 'badge-success' : 'badge-neutral'}`}
                        style={{ minWidth: 38, justifyContent: 'center' }}
                      >
                        {cfg.enabled ? 'ON' : 'OFF'}
                      </span>
                      <div className="progress-track">
                        <div
                          className={`progress-fill${cfg.enabled ? '' : ' off'}`}
                          style={{ width: `${cfg.rolloutPercentage || 0}%` }}
                        />
                      </div>
                      <span className="progress-pct">{cfg.rolloutPercentage || 0}%</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
