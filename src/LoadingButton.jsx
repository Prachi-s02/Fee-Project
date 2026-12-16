import React from 'react';

export default function LoadingButton({
  children,
  loading = false,
  disabled = false,
  type = 'submit',
  variant = 'primary',
  className = '',
  onClick
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`btn btn-${variant} ${loading ? 'btn-loading' : ''} ${className}`}
    >
      {loading ? (
        <>
          <span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
          <span>Processing...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
