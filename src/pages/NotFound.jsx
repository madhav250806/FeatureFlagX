import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="not-found">
      <div className="not-found-code">404</div>
      <h1 style={{ margin: '12px 0 8px' }}>Page not found</h1>
      <p className="text-secondary" style={{ maxWidth: 420, margin: '0 0 24px' }}>
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link to="/dashboard" className="btn btn-primary">
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>
    </div>
  );
}
