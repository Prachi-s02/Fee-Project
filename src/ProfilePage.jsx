import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

export default function ProfilePage() {
  const { user, updateProfile, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');

      authApi.getProfileStats(user.id)
        .then(data => setStats(data))
        .catch(err => console.error('Error fetching stats:', err));
    }
  }, [user]);

  const validate = () => {
    const errs = {};
    if (!name.trim()) {
      errs.name = 'Name cannot be empty.';
    } else if (name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters.';
    }

    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
      errs.phone = 'Phone number must contain exactly 10 digits.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setError('');
    try {
      await updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        phone: phone.trim()
      });
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="profile-page-wrapper">
      <div className="profile-grid">
        {/* Left Column: User Card */}
        <div className="card profile-user-card">
          <div className="profile-avatar-large">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <h3 className="profile-user-name">{user?.name}</h3>
          <p className="profile-user-email">{user?.email}</p>

          <div className="profile-stats-list">
            <div className="profile-stat-item">
              <span className="stat-label">Groups Joined</span>
              <strong className="stat-val">{stats?.groupsCount ?? 0}</strong>
            </div>
            <div className="profile-stat-item">
              <span className="stat-label">Total Expenses Paid</span>
              <strong className="stat-val text-primary">₹{Number(stats?.totalExpensesPaid ?? 0).toFixed(2)}</strong>
            </div>
            <div className="profile-stat-item">
              <span className="stat-label">Surplus Meals Shared</span>
              <strong className="stat-val text-success">{stats?.foodListingsCount ?? 0}</strong>
            </div>
            <div className="profile-stat-item">
              <span className="stat-label">Meals Rescued</span>
              <strong className="stat-val text-info">{stats?.foodRequestsCount ?? 0}</strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-block mt-4"
            onClick={handleLogout}
          >
            Log Out
          </button>
        </div>

        {/* Right Column: Edit Profile Form */}
        <div className="card profile-edit-card">
          <div className="card-header">
            <div>
              <h4 className="card-title">Edit Profile Information</h4>
              <p className="card-subtitle">Keep your campus contact info updated for food pickups</p>
            </div>
          </div>

          <FormError message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit} noValidate>
            <Input
              id="profile-name"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
              required
            />

            <Input
              id="profile-email"
              label="Email Address"
              value={user?.email || ''}
              disabled
            />

            <Input
              id="profile-phone"
              label="Phone Number (10 digits, for pickup coordination)"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={fieldErrors.phone}
            />

            <Textarea
              id="profile-bio"
              label="Bio / Hostel Details"
              placeholder="e.g. 3rd Year CSE, Hostel Block B Room 204. Loves Domino's pizza & Chai."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
            />

            <div className="form-actions-row">
              <LoadingButton
                type="submit"
                variant="primary"
                loading={saving || authLoading}
              >
                Save Profile Changes
              </LoadingButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
