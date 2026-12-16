import React from 'react';

export default function Input({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  disabled = false,
  min,
  max,
  step,
  className = '',
  autoComplete
}) {
  return (
    <div className={`form-group ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id}>
          {label} {required && <span className="required-star">*</span>}
        </label>
      )}
      <input
        id={id}
        name={name || id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        autoComplete={autoComplete}
        className={`form-input ${error ? 'input-error' : ''}`}
      />
      {error && <span className="field-error-message" role="alert">{error}</span>}
    </div>
  );
}
