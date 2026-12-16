import React from 'react';

export default function Textarea({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  required = false,
  error,
  disabled = false,
  className = ''
}) {
  return (
    <div className={`form-group ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id}>
          {label} {required && <span className="required-star">*</span>}
        </label>
      )}
      <textarea
        id={id}
        name={name || id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        required={required}
        disabled={disabled}
        className={`form-textarea ${error ? 'input-error' : ''}`}
      />
      {error && <span className="field-error-message" role="alert">{error}</span>}
    </div>
  );
}
