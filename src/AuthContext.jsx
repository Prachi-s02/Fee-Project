import React, { createContext, useState, useEffect, useContext } from 'react';
import { authApi } from '../services/api';
import { NotificationContext } from './NotificationContext';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('splitbite_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const notificationCtx = useContext(NotificationContext);

  // Sync user state with localStorage (storing only non-sensitive user identity)
  useEffect(() => {
    if (user) {
      localStorage.setItem('splitbite_user', JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        bio: user.bio || '',
        phone: user.phone || ''
      }));
    } else {
      localStorage.removeItem('splitbite_user');
      localStorage.removeItem('splitbite_group_id');
    }
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);
    setError('');
    try {
      const data = await authApi.login(email, password);
      setUser(data.user);
      if (notificationCtx?.showToast) {
        notificationCtx.showToast(`Welcome back, ${data.user.name}!`, 'success');
      }
      return data.user;
    } catch (err) {
      setError(err.message);
      if (notificationCtx?.showToast) {
        notificationCtx.showToast(err.message, 'error');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name, email, password) => {
    setLoading(true);
    setError('');
    try {
      const data = await authApi.signup(name, email, password);
      if (notificationCtx?.showToast) {
        notificationCtx.showToast('Account created successfully! Please log in.', 'success');
      }
      return data.user;
    } catch (err) {
      setError(err.message);
      if (notificationCtx?.showToast) {
        notificationCtx.showToast(err.message, 'error');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setError('');
    if (notificationCtx?.showToast) {
      notificationCtx.showToast('Logged out successfully.', 'info');
    }
  };

  const updateProfile = async (profileData) => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await authApi.updateProfile(user.id, profileData);
      setUser(res.user);
      if (notificationCtx?.showToast) {
        notificationCtx.showToast('Profile updated successfully!', 'success');
      }
      return res.user;
    } catch (err) {
      if (notificationCtx?.showToast) {
        notificationCtx.showToast(err.message, 'error');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        error,
        login,
        signup,
        logout,
        updateProfile,
        clearError: () => setError('')
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
