import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { selectCartItemCount, toggleCart } from '../../store/cartSlice';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const cartCount = useSelector(selectCartItemCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="app-header">
      <div className="header-inner">
        {/* Brand Logo */}
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="header-brand" onClick={closeMobileMenu}>
          <span className="brand-logo" role="img" aria-label="pizza">🍕</span>
          <div>
            <h1 className="brand-title">SplitBite</h1>
            <p className="brand-tagline">Share the food. Split the cost.</p>
          </div>
        </Link>

        {/* Mobile Header Controls */}
        <div className="mobile-header-controls">
          <button
            type="button"
            className="theme-toggle-btn theme-toggle-btn-compact mobile-theme-toggle"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            <span className="theme-toggle-icon" aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
          </button>

          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className={`header-nav ${mobileMenuOpen ? 'nav-open' : ''}`}>
          <div className="nav-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              onClick={closeMobileMenu}
            >
              Home
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Dashboard
                </NavLink>

                <NavLink
                  to="/groups"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  My Groups
                </NavLink>

                <NavLink
                  to="/food-order"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Order Food
                </NavLink>

                <NavLink
                  to="/food-sharing"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Food Sharing ♻️
                </NavLink>

                <NavLink
                  to="/profile"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Profile
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/signup"
                  className={({ isActive }) => `nav-link nav-btn-signup ${isActive ? 'nav-link-active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  Sign Up
                </NavLink>
              </>
            )}
          </div>

          {/* User actions, Theme Toggle & Redux Cart Trigger */}
          <div className="header-actions">
            {/* Theme Toggle Button (Desktop & Tablet) */}
            <button
              type="button"
              className="theme-toggle-btn desktop-theme-toggle"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              <span className="theme-toggle-icon" aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
              <span className="theme-toggle-text">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            {/* Redux Cart Button */}
            <button
              type="button"
              className="cart-trigger-btn"
              onClick={() => {
                dispatch(toggleCart());
                closeMobileMenu();
              }}
              title="View shared food cart"
              aria-label="Shopping Cart"
            >
              <span className="cart-icon">🛒</span>
              <span className="cart-text">Cart</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>

            {isAuthenticated && (
              <div className="user-dropdown">
                <Link to="/profile" className="user-profile-badge" onClick={closeMobileMenu}>
                  <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
                  <span className="user-name-short">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-outline btn-sm btn-logout"
                  title="Sign out"
                >
                  Log Out
                </button>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
