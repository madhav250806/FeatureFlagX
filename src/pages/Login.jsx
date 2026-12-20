import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Flag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { USE_MOCK } from '../config';
import { getErrorMessage } from '../utils/formatters';
import Loader from '../components/Loader';

export default function Login() {
  const { login, authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    try {
      const result = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${result.user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setErrors({});
    setSubmitError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand" style={{ fontSize: 20 }}>
            <span className="brand-icon" style={{ width: 40, height: 40 }}>
              <Flag size={20} strokeWidth={2.4} />
            </span>
            <span>
              Feature<span className="brand-accent">FlagX</span>
            </span>
          </span>
        </div>

        <h1 className="auth-title">Sign in to your workspace</h1>
        <p className="auth-subtitle">Manage feature rollouts, targeting rules, and environments.</p>

        {submitError && (
          <div className="alert alert-error mb-4" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-md" noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={authLoading}>
            {authLoading && <Loader inline />}
            Sign in
          </button>
        </form>

        {USE_MOCK && (
          <div className="demo-credentials">
            <strong>Demo Accounts (password: password123)</strong>
            <div className="demo-cred-buttons">
              <button
                type="button"
                className="demo-cred-btn"
                onClick={() => fillDemo('admin@featureflagx.io')}
              >
                Admin
              </button>
              <button
                type="button"
                className="demo-cred-btn"
                onClick={() => fillDemo('dev@featureflagx.io')}
              >
                Developer
              </button>
              <button
                type="button"
                className="demo-cred-btn"
                onClick={() => fillDemo('viewer@featureflagx.io')}
              >
                Viewer
              </button>
            </div>
          </div>
        )}

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
