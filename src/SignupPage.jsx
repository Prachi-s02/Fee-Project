import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

export default function SignupPage() {
  const { signup, loading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');

  const validate = () => {
    const errs = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) {
      errs.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters.';
    }

    if (!email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errs.password = 'Password is required.';
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Z]/.test(password)) {
      errs.password = 'Password must contain at least one uppercase letter (A-Z).';
    } else if (!/[a-z]/.test(password)) {
      errs.password = 'Password must contain at least one lowercase letter (a-z).';
    } else if (!/[0-9]/.test(password)) {
      errs.password = 'Password must contain at least one digit (0-9).';
    } else if (!/[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/~`]/.test(password)) {
      errs.password = 'Password must contain at least one special character (@, #, $, %, etc.).';
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setSuccessMsg('');

    if (!validate()) return;

    try {
      await signup(name.trim(), email.trim(), password);
      setSuccessMsg('Registration completed successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { state: { signupSuccess: 'Account created successfully! Please log in with your credentials.' } });
      }, 1200);
    } catch {
      // Error handled in AuthContext
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-icon">🍕</div>
          <h1 className="auth-title">SplitBite</h1>
          <p className="auth-subtitle">Share the food. Split the cost.</p>
          <div className="auth-tag">Create New Account</div>
        </div>

        <FormError message={error} onDismiss={clearError} />
        {successMsg && (
          <div className="form-success-banner" role="status">
            ✓ {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            id="signup-name"
            label="Full Name"
            placeholder="e.g. Rahul Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
            required
            autoComplete="name"
          />

          <Input
            id="signup-email"
            label="Email Address"
            type="email"
            placeholder="e.g. rahul@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            required
            autoComplete="email"
          />

          <PasswordInput
            id="signup-password"
            label="Password (min. 8 chars, A-Z, a-z, 0-9, special)"
            placeholder="e.g. Split@123"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            required
            autoComplete="new-password"
          />

          <PasswordInput
            id="signup-confirm-password"
            label="Confirm Password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            required
            autoComplete="new-password"
          />

          <LoadingButton
            type="submit"
            variant="primary"
            loading={loading}
            className="btn-block"
          >
            Create Account
          </LoadingButton>
        </form>

        <div className="auth-footer">
          <span>Already have an account? </span>
          <Link to="/login" className="link-button">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
