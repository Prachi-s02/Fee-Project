import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div className="footer-brand-section">
          <div className="footer-logo">
            <span role="img" aria-label="pizza">🍕</span>
            <strong>SplitBite</strong>
          </div>
          <p className="footer-tagline">Save Money → Share Food → Reduce Waste.</p>
          <p className="footer-subtext">
            Food expense-sharing & community surplus food rescue platform for students.
          </p>
        </div>

        <div className="footer-nav-col">
          <h4>Navigation</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/dashboard">Dashboard</Link></li>
            <li><Link to="/groups">My Groups</Link></li>
            <li><Link to="/food-order">Order Food</Link></li>
            <li><Link to="/food-sharing">Food Waste Reduction</Link></li>
          </ul>
        </div>

        <div className="footer-nav-col">
          <h4>Features</h4>
          <ul>
            <li>Equal Bill Splitting</li>
            <li>Shared Food Orders</li>
            <li>Surplus Food Rescue</li>
            <li>Group Settlement Balances</li>
            <li>Campus Food Circles</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 SplitBite. Share the food. Split the cost.</p>
      </div>
    </footer>
  );
}
