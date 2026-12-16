import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

export default function LoginPage() {
  const { login, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errs = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errs.password = 'Password is required.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();

    if (!validate()) return;

    try {
      await login(email.trim(), password);
      const destination = location.state?.from?.pathname || '/dashboard';
      navigate(destination, { replace: true });
    } catch {
      // Error handled in AuthContext and toast
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-icon">🍕</div>
          <h1 className="auth-title">SplitBite</h1>
          <p className="auth-subtitle">Share the food. Split the cost.</p>
          <div className="auth-tag">Welcome Back</div>
        </div>

        <FormError message={error} onDismiss={clearError} />
        {location.state?.signupSuccess && (
          <div className="form-success-banner" role="status">
            ✓ {location.state.signupSuccess}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            id="login-email"
            label="Email Address"
            type="email"
            placeholder="e.g. rahul@test.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            required
            autoComplete="email"
          />

          <PasswordInput
            id="login-password"
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            required
            autoComplete="current-password"
          />

          <LoadingButton
            type="submit"
            variant="primary"
            loading={loading}
            className="btn-block"
          >
            Log In
          </LoadingButton>
        </form>

        <div className="auth-footer">
          <span>Don't have an account? </span>
          <Link to="/signup" className="link-button">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
