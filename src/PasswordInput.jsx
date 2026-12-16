import React, { useState } from 'react';

export default function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  required = false,
  error,
  disabled = false,
  autoComplete = 'current-password',
  className = ''
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={`form-group ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id}>
          {label} {required && <span className="required-star">*</span>}
        </label>
      )}
      <div className="password-input-wrapper">
        <input
          id={id}
          name={name || id}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          className={`form-input password-input ${error ? 'input-error' : ''}`}
        />
        <button
          type="button"
          className="password-toggle-btn"
          onClick={() => setShowPassword(prev => !prev)}
          tabIndex={-1}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? '👁️' : '🔒'}
        </button>
      </div>
      {error && <span className="field-error-message" role="alert">{error}</span>}
    </div>
  );
}
