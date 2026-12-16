import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="home-hero">
        <h1 className="home-hero-title">
          SplitBite
        </h1>
        <p className="home-hero-tagline">
          Share the food. Split the cost.
        </p>
        <p className="home-hero-description">
          The ultimate student platform to <strong>Save Money</strong> through fair equal expense splitting,
          <strong> Share Food</strong> with friends and roommates, and <strong>Reduce Food Waste</strong> by
          rescuing campus surplus food meals.
        </p>

        <div className="home-hero-actions">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="btn btn-primary btn-lg">
                Go to Dashboard ➔
              </Link>
              <Link to="/food-order" className="btn btn-secondary btn-lg">
                Order & Split Food 🛒
              </Link>
            </>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary btn-lg">
                Get Started Free ➔
              </Link>
              <Link to="/login" className="btn btn-outline btn-lg">
                Log In to Your Account
              </Link>
            </>
          )}
        </div>

        {/* Value Chain Pill */}
        <div className="value-chain-card">
          <div className="value-step">
            <span className="step-icon">💰</span>
            <div className="step-content">
              <strong>Save Money</strong>
              <small>Equal split & zero hassle</small>
            </div>
          </div>
          <span className="chain-arrow">➔</span>
          <div className="value-step">
            <span className="step-icon">🍕</span>
            <div className="step-content">
              <strong>Share Food</strong>
              <small>Group food orders together</small>
            </div>
          </div>
          <span className="chain-arrow">➔</span>
          <div className="value-step">
            <span className="step-icon">♻️</span>
            <div className="step-content">
              <strong>Reduce Waste</strong>
              <small>Campus surplus food rescue</small>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="home-features">
        <div className="section-header text-center">
          <h2 className="section-title">Everything You Need for Campus Food Expenses</h2>
          <p className="section-subtitle">Coordinate meals, split expenses, and rescue surplus food</p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">⚖️</div>
            <h3>Transparent Equal Splitting</h3>
            <p>
              Log orders like a ₹900 pizza. Automatically calculate each member's ₹300 share,
              track who paid what, and show who owes what with step-by-step settlement instructions.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🛒</div>
            <h3>Shared Food Ordering (Redux)</h3>
            <p>
              Browse student food menus, build a shared cart with dynamic quantities and subtotals,
              and post the order directly as a group expense using Redux Toolkit state.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🌱</div>
            <h3>Campus Food Waste Reduction</h3>
            <p>
              Have surplus mess food or event snacks? List extra food portions with pickup locations
              so fellow students can claim and rescue good food before it gets wasted.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Zero-Reload React SPA</h3>
            <p>
              Fast navigation with React Router, Context API global auth and group state,
              and continuous SQLite database persistence across reloads and server restarts.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
