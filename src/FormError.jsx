import React from 'react';

export default function FormError({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="alert alert-danger" role="alert">
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="alert-close-btn"
          aria-label="Dismiss error"
        >
          ×
        </button>
      )}
    </div>
  );
}
