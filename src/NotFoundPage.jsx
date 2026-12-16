import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="not-found-container">
      <div className="not-found-card">
        <span className="not-found-icon">🍕 404</span>
        <h2>Oops! Page Not Found</h2>
        <p>
          The page or food bill you're searching for seems to have been eaten or moved.
        </p>
        <div className="mt-4">
          <Link to="/" className="btn btn-primary">
            Return to Homepage
          </Link>
          <Link to="/dashboard" className="btn btn-outline ml-3">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
